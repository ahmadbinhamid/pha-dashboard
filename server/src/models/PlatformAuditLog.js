// models/PlatformAuditLog.js
// Append-only record of every super admin action; survives tenant purges.

const { model, Schema } = require("mongoose");
const { buildSchema } = require("./base.model");
const { PLATFORM_AUDIT_ACTION } = require("../constants/platform.constants");

const platformAuditLogSchema = buildSchema(
  {
    actor_id: { type: Schema.Types.ObjectId, ref: "User", default: null },
    // Copied, so the entry still reads right after the account changes.
    actor_email: { type: String, default: null },
    action: { type: String, enum: Object.values(PLATFORM_AUDIT_ACTION), required: true },
    tenant_id: { type: Schema.Types.ObjectId, ref: "Tenant", default: null },
    tenant_name: { type: String, default: null },
    target_user_id: { type: Schema.Types.ObjectId, ref: "User", default: null },
    reason: { type: String, default: null },
    meta: { type: Schema.Types.Mixed, default: null },
    ip: { type: String, default: null },
    user_agent: { type: String, default: null },
  },
  { softDelete: false, timestamps: { createdAt: "created_at", updatedAt: false } },
);

platformAuditLogSchema.index({ created_at: -1 });
platformAuditLogSchema.index({ tenant_id: 1, created_at: -1 });
platformAuditLogSchema.index({ action: 1, created_at: -1 });

module.exports = model("PlatformAuditLog", platformAuditLogSchema);
