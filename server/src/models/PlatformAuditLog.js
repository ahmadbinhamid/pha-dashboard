// models/PlatformAuditLog.js
// Append-only record of every super admin action; survives tenant purges.

const { model, Schema } = require("mongoose");
const { buildSchema } = require("./base.model");
const { PLATFORM_AUDIT_ACTION, AUDIT_TARGET } = require("../constants/platform.constants");

const targetSchema = new Schema(
  {
    type: { type: String, enum: Object.values(AUDIT_TARGET), required: true },
    id: { type: String, default: null },
    label: { type: String, default: null },
  },
  { _id: false },
);

const platformAuditLogSchema = buildSchema(
  {
    actor_id: { type: Schema.Types.ObjectId, ref: "User", default: null },
    // Copied, so the entry still reads right after the account changes.
    actor_email: { type: String, default: null },
    actor_name: { type: String, default: null },
    action: { type: String, enum: Object.values(PLATFORM_AUDIT_ACTION), required: true },
    tenant_id: { type: Schema.Types.ObjectId, ref: "Tenant", default: null },
    tenant_name: { type: String, default: null },
    target_user_id: { type: Schema.Types.ObjectId, ref: "User", default: null },
    target: { type: targetSchema, default: null },
    before: { type: Schema.Types.Mixed, default: null },
    after: { type: Schema.Types.Mixed, default: null },
    impersonation_session_id: { type: Schema.Types.ObjectId, ref: "ImpersonationSession", default: null },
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
platformAuditLogSchema.index({ actor_id: 1, created_at: -1 });
platformAuditLogSchema.index({ impersonation_session_id: 1, created_at: -1 });

function refuseChange() {
  throw Object.assign(new Error("Audit log entries can't be changed or deleted"), { status: 403 });
}

// Immutable through Mongoose; test cleanup goes through the raw collection.
const WRITE_QUERIES = [
  "updateOne",
  "updateMany",
  "findOneAndUpdate",
  "replaceOne",
  "findOneAndReplace",
  "deleteOne",
  "deleteMany",
  "findOneAndDelete",
];
platformAuditLogSchema.pre(WRITE_QUERIES, { document: false, query: true }, refuseChange);
platformAuditLogSchema.pre("deleteOne", { document: true, query: false }, refuseChange);
platformAuditLogSchema.pre("save", function blockResave() {
  if (!this.isNew) refuseChange();
});

module.exports = model("PlatformAuditLog", platformAuditLogSchema);
