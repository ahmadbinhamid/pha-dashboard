// services/seed.service.js
// Idempotent first-run setup records; every call is safe to re-run.

const Tenant = require("../models/Tenant");
const Location = require("../models/Location");
const Category = require("../models/Category");

/** Finds the tenant by slug or creates it; `created` says which. */
async function ensureTenant(definition) {
  const existing = await Tenant.findOne({ slug: definition.slug });
  if (existing) return { tenant: existing, created: false };
  return { tenant: await Tenant.create(definition), created: true };
}

// One read and one insertMany per set, keyed by a field unique per tenant.
async function insertMissing(Model, key, tenantId, records) {
  const keys = records.map((r) => r[key]);
  const existing = await Model.find({ tenant_id: tenantId, [key]: { $in: keys } }).select(key).lean();
  const have = new Set(existing.map((r) => r[key]));
  const missing = records.filter((r) => !have.has(r[key]));
  if (missing.length) await Model.insertMany(missing.map((r) => ({ ...r, tenant_id: tenantId })));
  return { created: missing.map((r) => r[key]), existing: [...have] };
}

async function ensureLocations(tenantId, locations) {
  return insertMissing(Location, "name", tenantId, locations);
}

async function ensureCategories(tenantId, categories) {
  return insertMissing(Category, "slug", tenantId, categories);
}

module.exports = { ensureTenant, ensureLocations, ensureCategories };
