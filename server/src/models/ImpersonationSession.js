// models/ImpersonationSession.js
// One super admin's time inside one dealer's dashboard; never deleted.

const { model, Schema } = require("mongoose");
const { buildSchema } = require("./base.model");
const { IMPERSONATION_END_REASON } = require("../constants/platform.constants");

const impersonationSessionSchema = buildSchema(
  {
    actor_id: { type: Schema.Types.ObjectId, ref: "User", required: true },
    // Copied, so the record still reads right after the account changes.
    actor_email: { type: String, required: true },
    actor_name: { type: String, default: null },
    tenant_id: { type: Schema.Types.ObjectId, ref: "Tenant", required: true },
    tenant_name: { type: String, default: null },
    reason: { type: String, default: null },
    started_at: { type: Date, required: true },
    expires_at: { type: Date, required: true },
    ended_at: { type: Date, default: null },
    end_reason: { type: String, enum: [...Object.values(IMPERSONATION_END_REASON), null], default: null },
    // Writes made with the session's token; each is also in the audit log.
    action_count: { type: Number, default: 0 },
    ip: { type: String, default: null },
    user_agent: { type: String, default: null },
  },
  { softDelete: false },
);

impersonationSessionSchema.index({ actor_id: 1, ended_at: 1 });
impersonationSessionSchema.index({ tenant_id: 1, started_at: -1 });
impersonationSessionSchema.index({ started_at: -1 });

module.exports = model("ImpersonationSession", impersonationSessionSchema);
