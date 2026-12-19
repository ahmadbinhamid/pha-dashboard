// services/platform/platform-module.service.js
// Console management of the module/integration registry and its usage.

const PlatformModule = require("../../models/PlatformModule");
const Tenant = require("../../models/Tenant");
const registry = require("../module-registry.service");
const { recordAudit } = require("./platform-audit.service");
const { changedFields } = require("../../utils/auditValues");
const { httpError } = require("../../utils/http/httpError");
const { MODULE_KIND } = require("../../constants/module.constants");
const { PLATFORM_AUDIT_ACTION, AUDIT_TARGET } = require("../../constants/platform.constants");

const EDITABLE = ["name", "description", "permission_groups", "is_active", "sort_order"];
const FIELD_BY_KIND = { [MODULE_KIND.MODULE]: "modules", [MODULE_KIND.INTEGRATION]: "integrations" };
const targetOf = (row) => ({ type: AUDIT_TARGET.MODULE, id: row.key, label: row.name });

/** Per key: dealers holding it explicitly plus pre-registry (all) dealers. */
async function usageCounts(kind) {
  const field = FIELD_BY_KIND[kind];
  const [explicit, legacy] = await Promise.all([
    Tenant.aggregate([
      { $match: { [field]: { $type: "array" } } },
      { $unwind: `$${field}` },
      { $group: { _id: `$${field}`, count: { $sum: 1 } } },
    ]),
    Tenant.countDocuments({ [field]: null }),
  ]);
  const byKey = new Map(explicit.map((r) => [r._id, r.count]));
  return (row) => (row.is_active ? legacy : 0) + (byKey.get(row.key) ?? 0);
}

async function listModules(kind) {
  const rows = (await registry.listRegistry()).filter((r) => r.kind === kind);
  const countFor = await usageCounts(kind);
  return rows.map((row) => ({ ...row, tenant_count: countFor(row) }));
}

async function findOr404(key) {
  const row = await PlatformModule.findOne({ key }).lean();
  if (!row) throw httpError("Module not found", 404);
  return row;
}

async function createModule(payload, actor) {
  if (await PlatformModule.exists({ key: payload.key })) throw httpError("A module with that key already exists", 409);
  const row = await PlatformModule.create({ ...payload, created_by: actor.user._id });
  registry.clearRegistryCache();
  await recordAudit({ actor, action: PLATFORM_AUDIT_ACTION.MODULE_CREATE, target: targetOf(row), after: row.toObject() });
  return row.toObject();
}

async function updateModule(key, changes, actor) {
  const before = await findOr404(key);
  const set = Object.fromEntries(EDITABLE.filter((f) => changes[f] !== undefined).map((f) => [f, changes[f]]));
  const after = await PlatformModule.findOneAndUpdate({ key }, { $set: set }, { returnDocument: "after", runValidators: true }).lean();
  registry.clearRegistryCache();
  const diff = changedFields(before, after, EDITABLE);
  if (diff) await recordAudit({ actor, action: PLATFORM_AUDIT_ACTION.MODULE_UPDATE, target: targetOf(after), ...diff });
  return after;
}

/** Dealers granted `key`; pre-registry dealers count while it's active. */
async function listModuleTenants(key, { skip, limit }) {
  const row = await findOr404(key);
  const field = FIELD_BY_KIND[row.kind];
  const filter = row.is_active ? { $or: [{ [field]: key }, { [field]: null }] } : { [field]: key };
  const [items, total] = await Promise.all([
    Tenant.find(filter).select("name code status created_at").sort({ name: 1 }).skip(skip).limit(limit).lean(),
    Tenant.countDocuments(filter),
  ]);
  return { items, total };
}

module.exports = { listModules, createModule, updateModule, listModuleTenants };
