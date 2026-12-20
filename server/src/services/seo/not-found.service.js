// services/seo/not-found.service.js
// Storefront 404s without a redirect, so staff can point them somewhere.

const NotFoundHit = require("../../models/NotFoundHit");
const { httpError } = require("../../utils/http/httpError");
const { NOT_FOUND_IGNORED, MAX_NOT_FOUND_PATHS } = require("../../constants/seo.constants");

/** Drops the stalest paths once a store is over its cap. */
async function trimMisses(tenantId, max = MAX_NOT_FOUND_PATHS) {
  const excess = (await countMisses(tenantId)) - max;
  if (excess <= 0) return;
  const stalest = await NotFoundHit.find({ tenant_id: tenantId }, { _id: 1 }).sort({ last_hit_at: 1 }).limit(excess).lean();
  await NotFoundHit.deleteMany({ _id: { $in: stalest.map((h) => h._id) } });
}

// Anyone can request made-up paths, so a store keeps a bounded number.
async function saveMiss(tenantId, path) {
  const seen = { $inc: { hits: 1 }, $set: { last_hit_at: new Date() } };
  const { upsertedCount } = await NotFoundHit.updateOne({ tenant_id: tenantId, path }, seen, { upsert: true });
  if (upsertedCount) await trimMisses(tenantId);
}

/** Counts a dead path; never throws, a log failure must not break a page. */
async function recordMiss(tenantId, path) {
  if (!path || path === "/" || NOT_FOUND_IGNORED.test(path)) return;
  await saveMiss(tenantId, path).catch(() => {});
}

async function listMisses(tenantId, { skip = 0, limit = 25 } = {}) {
  const filter = { tenant_id: tenantId };
  const [items, total] = await Promise.all([
    NotFoundHit.find(filter).sort({ hits: -1, last_hit_at: -1 }).skip(skip).limit(limit).lean(),
    NotFoundHit.countDocuments(filter),
  ]);
  return { items, total };
}

async function dismissMiss(id, tenantId) {
  const { deletedCount } = await NotFoundHit.deleteOne({ _id: id, tenant_id: tenantId });
  if (!deletedCount) throw httpError("Not found", 404);
  return { _id: id };
}

/** A redirect now covers the path, so it's no longer a dead link. */
async function clearMiss(tenantId, path) {
  await NotFoundHit.deleteOne({ tenant_id: tenantId, path });
}

function countMisses(tenantId) {
  return NotFoundHit.countDocuments({ tenant_id: tenantId });
}

const probeFilter = (tenantId) => ({ path: NOT_FOUND_IGNORED, ...(tenantId && { tenant_id: tenantId }) });

/** Logged bot probes: how many, and the most requested paths. */
async function previewProbes({ tenantId = null, sampleSize = 50 } = {}) {
  const filter = probeFilter(tenantId);
  const [matched, total, sample] = await Promise.all([
    NotFoundHit.countDocuments(filter),
    NotFoundHit.countDocuments(tenantId ? { tenant_id: tenantId } : {}),
    NotFoundHit.find(filter, { path: 1, hits: 1 }).sort({ hits: -1 }).limit(sampleSize).lean(),
  ]);
  return { matched, total, sample };
}

/** Deletes probes logged before the filter knew them. */
async function deleteProbes({ tenantId = null } = {}) {
  const { deletedCount } = await NotFoundHit.deleteMany(probeFilter(tenantId));
  return deletedCount;
}

module.exports = {
  recordMiss,
  trimMisses,
  listMisses,
  dismissMiss,
  clearMiss,
  countMisses,
  previewProbes,
  deleteProbes,
};
