// services/tenant.service.js
// Tenant lookups, status gates and signup (a tenant plus its first Admin).

const Tenant = require("../models/Tenant");
const Location = require("../models/Location");
const { createUser } = require("./user.service");
const { generateSlug, ensureUniqueSlug } = require("../utils/slug");
const { USER_ROLE, USER_STATUS } = require("../constants/user.constants");
const { seedSystemRoles } = require("./role.service");
const { seedMainWarehouse } = require("./warehouse-seed.service");
const { addMember } = require("./membership.service");
const { SYSTEM_ROLE } = require("../constants/access.constants");
const { TENANT_STATUS } = require("../constants/tenant.constants");
const { TENANT_STATUS_CACHE_MS } = require("../constants/platform.constants");

function httpError(message, status) {
  return Object.assign(new Error(message), { status });
}

// Labels each organization a multi-tenant account can choose between.
async function findTenantsByIds(ids) {
  return Tenant.find({ _id: { $in: ids } }).select("name slug");
}

async function findTenantById(id) {
  return Tenant.findById(id);
}

// Emails are unique per tenant, so joining a tenant resolves it by slug first.
async function findTenantBySlug(slug) {
  return Tenant.findOne({ slug });
}

// Guest (no-JWT) routes may only act on an active tenant.
async function findActiveTenantBySlug(slug) {
  return Tenant.findOne({ slug, status: TENANT_STATUS.ACTIVE });
}

async function findActiveTenantById(id) {
  return Tenant.findOne({ _id: id, status: TENANT_STATUS.ACTIVE });
}

// Auth's fallback when the default organisation is suspended.
async function findActiveTenantsByIds(ids) {
  return Tenant.find({ _id: { $in: ids }, status: TENANT_STATUS.ACTIVE });
}

const statusCache = new Map();

// Small set, read by every sweep; cached so a sweep costs one query a minute.
async function tenantIdsWithStatus(statuses) {
  const key = [...statuses].sort().join(",");
  const hit = statusCache.get(key);
  if (hit && hit.expires > Date.now()) return hit.ids;
  const rows = await Tenant.find({ status: { $in: statuses } }).select("_id").lean();
  const ids = rows.map((t) => t._id);
  statusCache.set(key, { ids, expires: Date.now() + TENANT_STATUS_CACHE_MS });
  return ids;
}

/** Suspended, deactivated and archived: no mail, sweeps or channel pushes. */
function inactiveTenantIds() {
  return tenantIdsWithStatus([TENANT_STATUS.SUSPENDED, TENANT_STATUS.INACTIVE, TENANT_STATUS.ARCHIVED]);
}

/** Archived only: inbound eBay sync keeps running while suspended. */
function archivedTenantIds() {
  return tenantIdsWithStatus([TENANT_STATUS.ARCHIVED]);
}

// Same process only; other processes catch up within TENANT_STATUS_CACHE_MS.
function clearTenantStatusCache() {
  statusCache.clear();
}

// Order/invoice prefix (e.g. "PHA-00001"); fixed fallback when no letters.
function baseCodeFromCompanyName(companyName) {
  const letters = companyName.toUpperCase().replace(/[^A-Z]/g, "");
  return letters.slice(0, 4) || "TEN";
}

async function ensureUniqueCode(baseCode) {
  let code = baseCode;
  let counter = 2;
  while (true) {
    const exists = await Tenant.findOne({ code });
    if (!exists) return code;
    code = `${baseCode}${counter}`;
    counter++;
  }
}

/** Tenant with a unique slug/code; retries a lost check-then-create race. */
async function createTenantRecord({ company_name, ...fields }) {
  const baseSlug = generateSlug(company_name);
  if (!baseSlug) throw httpError("Company name must contain at least one letter or number", 400);

  const MAX_ATTEMPTS = 5;
  for (let attempt = 0; ; attempt++) {
    const slug = await ensureUniqueSlug(Tenant, baseSlug);
    const code = await ensureUniqueCode(baseCodeFromCompanyName(company_name));
    try {
      return await Tenant.create({ name: company_name, company_name, ...fields, slug, code });
    } catch (err) {
      const isSlugOrCodeConflict =
        err.code === 11000 && err.keyPattern && ("slug" in err.keyPattern || "code" in err.keyPattern);
      if (!isSlugOrCodeConflict || attempt === MAX_ATTEMPTS - 1) throw err;
    }
  }
}

async function registerTenantWithAdmin({ company_name, first_name, last_name, email, password }) {
  const tenant = await createTenantRecord({ company_name });

  try {
    const user = await createUser({
      tenant_id: tenant._id,
      first_name,
      last_name,
      email,
      password,
      role: USER_ROLE.ADMIN,
      status: USER_STATUS.ACTIVE,
      verified_at: new Date(),
    });

    // Membership, not User.tenant_id, grants access; the owner needs one.
    const roles = await seedSystemRoles(tenant._id);
    await addMember({
      tenantId: tenant._id,
      userId: user._id,
      roleId: roles[SYSTEM_ROLE.ADMIN]._id,
    });
    await seedMainWarehouse(tenant._id);

    return { tenant, user };
  } catch (err) {
    // No transactions on standalone Mongo; drop the orphan to free its slug/code.
    await Promise.all([Tenant.deleteOne({ _id: tenant._id }), Location.collection.deleteMany({ tenant_id: tenant._id })]);
    throw err;
  }
}

module.exports = {
  createTenantRecord,
  registerTenantWithAdmin,
  findTenantsByIds,
  findTenantById,
  findTenantBySlug,
  findActiveTenantBySlug,
  findActiveTenantById,
  findActiveTenantsByIds,
  inactiveTenantIds,
  archivedTenantIds,
  clearTenantStatusCache,
};
