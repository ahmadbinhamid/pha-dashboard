// services/module-registry.service.js
// Registry reads and the per-tenant module scope every tenant request uses.

const PlatformModule = require("../models/PlatformModule");
const Tenant = require("../models/Tenant");
const {
  MODULE_KIND,
  MODULE_REGISTRY_CACHE_MS,
  DEFAULT_MODULES,
  DEFAULT_INTEGRATIONS,
} = require("../constants/module.constants");

const PUBLIC_FIELDS = "key kind name description permission_groups is_active sort_order";

let cache = null;
let seeded = false;

/** Insert-only upsert, so console edits survive and racing processes agree. */
async function ensureDefaultModules() {
  if (seeded) return;
  const defaults = [...DEFAULT_MODULES, ...DEFAULT_INTEGRATIONS];
  await PlatformModule.bulkWrite(
    defaults.map((def) => ({
      updateOne: { filter: { key: def.key }, update: { $setOnInsert: def }, upsert: true },
    })),
    { ordered: false },
  );
  seeded = true;
}

/** Every registry row, modules then integrations, in display order. */
async function listRegistry() {
  await ensureDefaultModules();
  return PlatformModule.find({}).select(PUBLIC_FIELDS).sort({ kind: -1, sort_order: 1, name: 1 }).lean();
}

/** Cached registry; writes call clearRegistryCache in this process. */
async function getRegistry() {
  if (cache && cache.expires > Date.now()) return cache.rows;
  const rows = await listRegistry();
  cache = { rows, expires: Date.now() + MODULE_REGISTRY_CACHE_MS };
  return rows;
}

function clearRegistryCache() {
  cache = null;
}

const activeKeys = (rows, kind) => rows.filter((r) => r.kind === kind && r.is_active).map((r) => r.key);

// null (pre-registry tenants) means every active key, so nothing changes.
function enabledKeys(granted, active) {
  if (!Array.isArray(granted)) return active;
  const allowed = new Set(active);
  return granted.filter((key) => allowed.has(key));
}

/** Groups no enabled module unlocks; groups no module owns stay open. */
function blockedGroupsFor(rows, enabledModules) {
  const enabled = new Set(enabledModules);
  const owned = new Set();
  const unlocked = new Set();
  for (const row of rows) {
    if (row.kind !== MODULE_KIND.MODULE) continue;
    for (const group of row.permission_groups) {
      owned.add(group);
      if (enabled.has(row.key)) unlocked.add(group);
    }
  }
  return new Set([...owned].filter((group) => !unlocked.has(group)));
}

/** What a tenant may use: module and integration keys plus blocked groups. */
async function scopeForTenant(tenant) {
  const rows = await getRegistry();
  const modules = enabledKeys(tenant?.modules, activeKeys(rows, MODULE_KIND.MODULE));
  const integrations = enabledKeys(tenant?.integrations, activeKeys(rows, MODULE_KIND.INTEGRATION));
  return { modules, integrations, blockedGroups: blockedGroupsFor(rows, modules) };
}

async function scopeForTenantId(tenantId) {
  const tenant = await Tenant.findById(tenantId).select("modules integrations").lean();
  return scopeForTenant(tenant);
}

/** Drops permissions whose group belongs only to disabled modules. */
function maskPermissions(permissions, scope) {
  if (!scope?.blockedGroups?.size) return permissions;
  return permissions.filter((p) => !scope.blockedGroups.has(p.split(".")[0]));
}

/** Active rows for the public onboarding form, without internal fields. */
async function listSelectableRegistry() {
  const rows = await getRegistry();
  const pick = ({ key, name, description }) => ({ key, name, description });
  return {
    modules: rows.filter((r) => r.kind === MODULE_KIND.MODULE && r.is_active).map(pick),
    integrations: rows.filter((r) => r.kind === MODULE_KIND.INTEGRATION && r.is_active).map(pick),
  };
}

/** Keys the registry doesn't hold for `kind`; callers refuse them. */
async function unknownKeys(keys = [], kind) {
  const rows = await getRegistry();
  const known = new Set(rows.filter((r) => r.kind === kind).map((r) => r.key));
  return keys.filter((key) => !known.has(key));
}

module.exports = {
  ensureDefaultModules,
  listRegistry,
  getRegistry,
  clearRegistryCache,
  scopeForTenant,
  scopeForTenantId,
  maskPermissions,
  listSelectableRegistry,
  unknownKeys,
};
