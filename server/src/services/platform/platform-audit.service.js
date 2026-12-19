// services/platform/platform-audit.service.js

const PlatformAuditLog = require("../../models/PlatformAuditLog");
const { logger } = require("../../loaders/logging");
const { normaliseIp } = require("../../utils/platformRequest");
const { escapeRegex } = require("../../utils/regex");
const { fullName } = require("../../utils/user");

const actorNameOf = (actor) => actor?.name ?? (actor?.user ? fullName(actor.user) || null : null);

/** `actor` is { user, ip, userAgent } from platformRequest.actorOf(req). */
async function recordAudit({
  actor = null,
  action,
  tenant = null,
  targetUserId = null,
  target = null,
  before = null,
  after = null,
  impersonationSessionId = null,
  reason = null,
  meta = null,
}) {
  try {
    await PlatformAuditLog.create({
      actor_id: actor?.user?._id ?? actor?.id ?? null,
      actor_email: actor?.user?.email ?? actor?.email ?? null,
      actor_name: actorNameOf(actor),
      action,
      tenant_id: tenant?._id ?? null,
      tenant_name: tenant?.name ?? null,
      target_user_id: targetUserId,
      target,
      before,
      after,
      impersonation_session_id: impersonationSessionId,
      reason,
      meta,
      ip: actor?.ip ? normaliseIp(actor.ip) : null,
      user_agent: actor?.userAgent ?? null,
    });
  } catch (err) {
    // NOTE: never fail the action itself; the error log keeps the trail.
    logger.error(`[platform-audit] failed to record ${action}: ${err.message}`);
  }
}

function dateRange(from, to) {
  if (!from && !to) return null;
  const range = {};
  if (from) range.$gte = new Date(from);
  if (to) range.$lte = new Date(to);
  return range;
}

function auditFilter({ action, tenantId, actorId, sessionId, from, to, search }) {
  const filter = {};
  if (action) filter.action = action;
  if (tenantId) filter.tenant_id = tenantId;
  if (actorId) filter.actor_id = actorId;
  if (sessionId) filter.impersonation_session_id = sessionId;
  const created = dateRange(from, to);
  if (created) filter.created_at = created;
  if (search?.trim()) {
    const re = new RegExp(escapeRegex(search.trim()), "i");
    filter.$or = ["actor_email", "actor_name", "tenant_name", "target.label", "reason"].map((f) => ({ [f]: re }));
  }
  return filter;
}

async function listAuditLogs({ skip, limit, ...criteria }) {
  const filter = auditFilter(criteria);
  const [items, total] = await Promise.all([
    PlatformAuditLog.find(filter).sort({ created_at: -1 }).skip(skip).limit(limit).lean(),
    PlatformAuditLog.countDocuments(filter),
  ]);
  return { items, total };
}

/** Super admins who appear in the log, for the "administrator" filter. */
async function listAuditActors() {
  const rows = await PlatformAuditLog.aggregate([
    { $match: { actor_id: { $ne: null } } },
    { $group: { _id: "$actor_id", email: { $last: "$actor_email" }, name: { $last: "$actor_name" } } },
    { $sort: { email: 1 } },
  ]);
  return rows.map((r) => ({ _id: r._id, email: r.email, name: r.name }));
}

module.exports = { recordAudit, listAuditLogs, listAuditActors };
