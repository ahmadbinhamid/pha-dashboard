// services/platform/platform-audit.service.js

const PlatformAuditLog = require("../../models/PlatformAuditLog");
const { logger } = require("../../loaders/logging");
const { normaliseIp } = require("../../utils/platformRequest");

/** `actor` is { user, ip, userAgent } from platformRequest.actorOf(req). */
async function recordAudit({ actor = null, action, tenant = null, targetUserId = null, reason = null, meta = null }) {
  try {
    await PlatformAuditLog.create({
      actor_id: actor?.user?._id ?? null,
      actor_email: actor?.user?.email ?? actor?.email ?? null,
      action,
      tenant_id: tenant?._id ?? null,
      tenant_name: tenant?.name ?? null,
      target_user_id: targetUserId,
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

async function listAuditLogs({ action, tenantId, actorId, skip, limit }) {
  const filter = {};
  if (action) filter.action = action;
  if (tenantId) filter.tenant_id = tenantId;
  if (actorId) filter.actor_id = actorId;

  const [items, total] = await Promise.all([
    PlatformAuditLog.find(filter).sort({ created_at: -1 }).skip(skip).limit(limit).lean(),
    PlatformAuditLog.countDocuments(filter),
  ]);
  return { items, total };
}

module.exports = { recordAudit, listAuditLogs };
