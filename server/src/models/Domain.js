// models/Domain.js
// Tenant's custom hostname, DNS TXT-verified; used for the CORS allowlist.

const { model, Schema } = require("mongoose");
const crypto = require("crypto");
const { buildSchema } = require("./base.model");
const { DOMAIN_STATUS } = require("../constants/domain.constants");

const domainSchema = buildSchema({
  tenant_id: { type: Schema.Types.ObjectId, ref: "Tenant", required: true, index: true },
  // Unique through the partial indexes below, so deleted names re-register.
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

// Only a verified claim is exclusive, so nobody can squat on a domain.
domainSchema.index(
  { hostname: 1 },
  {
    name: "unique_verified_hostname",
    unique: true,
    partialFilterExpression: { deleted_at: null, status: DOMAIN_STATUS.ACTIVE },
  },
);
domainSchema.index(
  { tenant_id: 1, hostname: 1 },
  { name: "unique_hostname_per_tenant", unique: true, partialFilterExpression: { deleted_at: null } },
);

domainSchema.statics.generateVerificationToken = function generateVerificationToken() {
  return crypto.randomUUID();
};

module.exports = model("Domain", domainSchema);
