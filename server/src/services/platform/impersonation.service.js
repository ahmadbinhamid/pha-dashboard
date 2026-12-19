// services/platform/impersonation.service.js
// Super admin sessions inside a dealer's dashboard: start, check, log, end.

const config = require("../../config");
const ImpersonationSession = require("../../models/ImpersonationSession");
const Tenant = require("../../models/Tenant");
const { recordAudit } = require("./platform-audit.service");
const { getSettings } = require("./platform-settings.service");
const { signJwt } = require("../../utils/auth/jwt");
const { httpError } = require("../../utils/http/httpError");
const { fullName } = require("../../utils/user");
const { normaliseIp } = require("../../utils/platformRequest");
const { auditableBody } = require("../../utils/auditValues");
const { TENANT_STATUS } = require("../../constants/tenant.constants");
const {
  IMPERSONATION_AUDIENCE,
  IMPERSONATION_END_REASON,
  PLATFORM_AUDIT_ACTION,
  AUDIT_TARGET,
} = require("../../constants/platform.constants");

const MINUTE_MS = 60 * 1000;
const sessionTarget = (session) => ({ type: AUDIT_TARGET.SESSION, id: String(session._id), label: session.tenant_name });
const tenantRef = (session) => ({ _id: session.tenant_id, name: session.tenant_name });

// The fragment never reaches a server, so the token stays out of every log.
const entryUrl = (token) => `${config.emailBrand.clientUrl.replace(/\/$/, "")}/impersonate#token=${encodeURIComponent(token)}`;

/** Closes a session once; the first reason given wins. */
async function closeSession(sessionId, endReason, filter = {}) {
  return ImpersonationSession.findOneAndUpdate(
    { _id: sessionId, ended_at: null, ...filter },
    { $set: { ended_at: new Date(), end_reason: endReason } },
    { returnDocument: "after" },
  ).lean();
}

async function auditEnd(session, actor) {
  await recordAudit({
    actor,
    action: PLATFORM_AUDIT_ACTION.IMPERSONATION_END,
    tenant: tenantRef(session),
    target: sessionTarget(session),
    impersonationSessionId: session._id,
    meta: { end_reason: session.end_reason, action_count: session.action_count, started_at: session.started_at },
  });
}

// One live session per admin: a new one closes the old one first.
async function closeOpenSessionsOf(actor) {
  const open = await ImpersonationSession.find({ actor_id: actor.user._id, ended_at: null }).select("_id").lean();
  for (const { _id } of open) {
    const closed = await closeSession(_id, IMPERSONATION_END_REASON.REPLACED);
    if (closed) await auditEnd(closed, actor);
  }
}

/** Opens a session and the dashboard link that enters it. */
async function startSession(tenantId, { reason = null }, actor) {
  const tenant = await Tenant.findById(tenantId).select("name status").lean();
  if (!tenant) throw httpError("Dealer not found", 404);
  if (tenant.status !== TENANT_STATUS.ACTIVE) {
    throw httpError(`This dealer is ${tenant.status}; activate it before impersonating`, 409);
  }

  await closeOpenSessionsOf(actor);
  const { impersonation_minutes: minutes } = await getSettings();
  const now = new Date();
  const session = await ImpersonationSession.create({
    actor_id: actor.user._id,
    actor_email: actor.user.email,
    actor_name: fullName(actor.user) || null,
    tenant_id: tenant._id,
    tenant_name: tenant.name,
    reason,
    started_at: now,
    expires_at: new Date(now.getTime() + minutes * MINUTE_MS),
    ip: actor.ip ? normaliseIp(actor.ip) : null,
    user_agent: actor.userAgent ?? null,
  });

  const token = signJwt(
    { sub: String(actor.user._id), sid: String(session._id), tid: String(tenant._id) },
    { audience: IMPERSONATION_AUDIENCE, expiresIn: `${minutes}m` },
  );
  await recordAudit({
    actor,
    action: PLATFORM_AUDIT_ACTION.IMPERSONATION_START,
    tenant,
    target: sessionTarget(session),
    impersonationSessionId: session._id,
    reason,
    meta: { expires_at: session.expires_at },
  });
  return { session: session.toObject(), url: entryUrl(token), expires_at: session.expires_at };
}

/** The live session a token names, or null once ended or expired. */
async function findLiveSession({ sid, sub, tid }) {
  return ImpersonationSession.findOne({
    _id: sid,
    actor_id: sub,
    tenant_id: tid,
    ended_at: null,
    expires_at: { $gt: new Date() },
  }).lean();
}

/** Exit from the dashboard banner; the admin is the session's own actor. */
async function exitSession(session, actor) {
  const closed = await closeSession(session._id, IMPERSONATION_END_REASON.EXIT);
  if (closed) await auditEnd(closed, actor);
  return closed;
}

/** Ended from the console, by any super admin. */
async function endSessionById(sessionId, actor) {
  const closed = await closeSession(sessionId, IMPERSONATION_END_REASON.ENDED_BY_ADMIN);
  if (!closed) throw httpError("That session has already ended", 409);
  await auditEnd(closed, actor);
  return closed;
}

/** One audit entry per write made inside a session; never throws. */
async function recordSessionWrite(session, actor, { method, path, status, body }) {
  await Promise.all([
    recordAudit({
      actor,
      action: PLATFORM_AUDIT_ACTION.IMPERSONATION_ACTION,
      tenant: tenantRef(session),
      target: { type: AUDIT_TARGET.REQUEST, id: null, label: `${method} ${path}` },
      after: auditableBody(body),
      impersonationSessionId: session._id,
      meta: { method, path, status },
    }),
    ImpersonationSession.updateOne({ _id: session._id }, { $inc: { action_count: 1 } }).catch(() => null),
  ]);
}

function sessionState(session, now = Date.now()) {
  if (session.ended_at) return "ended";
  return new Date(session.expires_at).getTime() <= now ? "expired" : "active";
}

/** Sessions newest first; expired ones read as ended at their expiry. */
async function listSessions({ tenantId, actorId, activeOnly, skip, limit }) {
  const filter = {};
  if (tenantId) filter.tenant_id = tenantId;
  if (actorId) filter.actor_id = actorId;
  if (activeOnly) Object.assign(filter, { ended_at: null, expires_at: { $gt: new Date() } });
  const [rows, total] = await Promise.all([
    ImpersonationSession.find(filter).sort({ started_at: -1 }).skip(skip).limit(limit).lean(),
    ImpersonationSession.countDocuments(filter),
  ]);
  return { items: rows.map((s) => ({ ...s, state: sessionState(s) })), total };
}

/** What the dashboard banner shows. */
function bannerView(session) {
  return {
    session_id: session._id,
    tenant_id: session.tenant_id,
    tenant_name: session.tenant_name,
    actor_name: session.actor_name,
    actor_email: session.actor_email,
    started_at: session.started_at,
    expires_at: session.expires_at,
  };
}

module.exports = {
  startSession,
  findLiveSession,
  exitSession,
  endSessionById,
  recordSessionWrite,
  listSessions,
  bannerView,
};
