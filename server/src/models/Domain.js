// models/Domain.js
// Tenant's custom hostname, DNS TXT-verified; used for the CORS allowlist.

const { model, Schema } = require("mongoose");
const crypto = require("crypto");
const { buildSchema } = require("./base.model");
const { DOMAIN_STATUS } = require("../constants/domain.constants");

const domainSchema = buildSchema({
  tenant_id: { type: Schema.Types.ObjectId, ref: "Tenant", required: true, index: true },
  // Unique via partial index, not unique:true, so soft-deleted names re-register
  hostname: { type: String, required: true, trim: true, lowercase: true },
  status: {
    type: String,
    enum: Object.values(DOMAIN_STATUS),
    default: DOMAIN_STATUS.PENDING,
  },
  // One default per tenant, enforced in domain.service.js, not the schema.
  is_default: { type: Boolean, default: false },
  // Published as a TXT record at _pha-verify.<hostname> to prove ownership.
  verification_token: { type: String, required: true },
  verified_at: { type: Date, default: null },
});

domainSchema.index(
  { hostname: 1 },
  { unique: true, partialFilterExpression: { deleted_at: null } },
);

domainSchema.statics.generateVerificationToken = function generateVerificationToken() {
  return crypto.randomUUID();
};

module.exports = model("Domain", domainSchema);
