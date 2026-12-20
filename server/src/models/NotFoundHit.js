// models/NotFoundHit.js
// A storefront path that 404'd with no redirect, counted for the SEO team.

const { model, Schema } = require("mongoose");
const { buildSchema } = require("./base.model");
const { NOT_FOUND_RETENTION_DAYS } = require("../constants/seo.constants");

const notFoundHitSchema = buildSchema(
  {
    tenant_id: { type: Schema.Types.ObjectId, ref: "Tenant", required: true },
    // Normalised like Redirect.from_path, so one can be made from it.
    path: { type: String, required: true },
    hits: { type: Number, default: 0 },
    last_hit_at: { type: Date, default: Date.now },
  },
  { softDelete: false },
);

notFoundHitSchema.index({ tenant_id: 1, path: 1 }, { unique: true });
notFoundHitSchema.index({ tenant_id: 1, hits: -1 });
// Finds a full log's stalest paths.
notFoundHitSchema.index({ tenant_id: 1, last_hit_at: 1 });
// Dead links nobody has followed in a while drop off by themselves.
notFoundHitSchema.index({ last_hit_at: 1 }, { expireAfterSeconds: NOT_FOUND_RETENTION_DAYS * 86400 });

module.exports = model("NotFoundHit", notFoundHitSchema);
