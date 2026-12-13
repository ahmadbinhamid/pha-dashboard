// services/tenant-refs.service.js
// Ids from a request body are trusted only once the tenant is seen to own them.

const { model, isValidObjectId } = require("mongoose");
// Registered here so model() resolves whatever loads first.
require("../models/Attachment");
require("../models/Category");
require("../models/Product");
require("../models/Discount");

/** The given ids this tenant owns, order kept; foreign ids are dropped. */
async function ownedRefs(modelName, ids, tenantId) {
  const candidates = (Array.isArray(ids) ? ids : []).map((id) => String(id?._id ?? id ?? "")).filter(isValidObjectId);
  if (!candidates.length) return [];
  const rows = await model(modelName).find({ _id: { $in: candidates }, tenant_id: tenantId }).select("_id").lean();
  const owned = new Set(rows.map((r) => String(r._id)));
  return candidates.filter((id) => owned.has(id));
}

module.exports = { ownedRefs };
