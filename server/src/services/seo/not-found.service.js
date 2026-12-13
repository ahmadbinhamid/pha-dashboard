// services/seo/not-found.service.js
// Storefront 404s without a redirect, so staff can point them somewhere.

const NotFoundHit = require("../../models/NotFoundHit");
const { httpError } = require("../../utils/http/httpError");
const { NOT_FOUND_IGNORED, MAX_NOT_FOUND_PATHS } = require("../../constants/seo.constants");

// Anyone can request made-up paths, so a store keeps a bounded number.
async function saveMiss(tenantId, path) {
  const seen = { $inc: { hits: 1 }, $set: { last_hit_at: new Date() } };
  const { matchedCount } = await NotFoundHit.updateOne({ tenant_id: tenantId, path }, seen);
  if (matchedCount || (await countMisses(tenantId)) >= MAX_NOT_FOUND_PATHS) return;
  await NotFoundHit.updateOne({ tenant_id: tenantId, path }, seen, { upsert: true });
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

module.exports = { recordMiss, listMisses, dismissMiss, clearMiss, countMisses };
