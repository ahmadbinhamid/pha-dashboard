// services/platform/tenant-purge.service.js
// Permanent tenant deletion: files, search index, then every tenant row.

const mongoose = require("mongoose");
const Tenant = require("../../models/Tenant");
const Membership = require("../../models/Membership");
const Attachment = require("../../models/Attachment");
const { removeAttachmentFile } = require("../attachment.service");
const { deleteTenantFromIndex } = require("../search/product.search.service");
const { clearTenantStatusCache } = require("../tenant.service");
const { hostsSuperadmin } = require("./platform-tenant.service");
const { recordAudit } = require("./platform-audit.service");
const { logger } = require("../../loaders/logging");
const { TENANT_STATUS } = require("../../constants/tenant.constants");
const { PLATFORM_AUDIT_ACTION, PURGE_CHUNK_SIZE } = require("../../constants/platform.constants");

// The audit trail must outlive the tenant it describes.
const KEEP_COLLECTIONS = new Set(["tenants", "platformauditlogs"]);

async function removeUploadedFiles(tenantId) {
  const cursor = Attachment.find({ tenant_id: tenantId }).setOptions({ withDeleted: true }).select("file_name").lean().cursor();
  let removed = 0;
  for await (const attachment of cursor) {
    try {
      removeAttachmentFile(attachment.file_name);
      removed++;
    } catch (err) {
      logger.warn(`[tenant-purge] ${tenantId}: could not remove ${attachment.file_name}: ${err.message}`);
    }
  }
  return removed;
}

// Typesense being down must not strand a half-purged tenant in Mongo.
async function removeFromSearch(tenantId) {
  try {
    await deleteTenantFromIndex(tenantId);
  } catch (err) {
    logger.warn(`[tenant-purge] ${tenantId}: search index cleanup failed: ${err.message}`);
  }
}

// Legacy stock rows have no tenant_id, so match them by product and location.
async function deleteStockByOwner(db, tenantId) {
  let deleted = 0;
  for (const [collection, field] of [["products", "product"], ["locations", "location"]]) {
    const cursor = db.collection(collection).find({ tenant_id: tenantId }, { projection: { _id: 1 } });
    let ids = [];
    const flush = async () => {
      const byOwner = { [field]: { $in: ids } };
      const [inv, hist] = await Promise.all([
        db.collection("inventories").deleteMany(byOwner),
        db.collection("inventoryhistories").deleteMany(byOwner),
      ]);
      deleted += inv.deletedCount + hist.deletedCount;
      ids = [];
    };
    for await (const doc of cursor) {
      ids.push(doc._id);
      if (ids.length >= PURGE_CHUNK_SIZE) await flush();
    }
    if (ids.length) await flush();
  }
  return deleted;
}

// People invited from elsewhere keep their account for their other orgs.
async function usersInOtherTenants(tenantId) {
  const own = await mongoose.connection.db
    .collection("users")
    .find({ tenant_id: tenantId }, { projection: { _id: 1 } })
    .toArray();
  if (!own.length) return [];
  return Membership.distinct("user_id", { user_id: { $in: own.map((u) => u._id) }, tenant_id: { $ne: tenantId } });
}

async function deleteTenantRows(db, tenantId) {
  const keepUserIds = await usersInOtherTenants(tenantId);
  const collections = await db.listCollections({}, { nameOnly: true }).toArray();
  const deleted = {};
  for (const { name } of collections) {
    if (KEEP_COLLECTIONS.has(name)) continue;
    const filter = { tenant_id: tenantId };
    if (name === "users" && keepUserIds.length) filter._id = { $nin: keepUserIds };
    const { deletedCount } = await db.collection(name).deleteMany(filter);
    if (deletedCount) deleted[name] = deletedCount;
  }
  // Counter ids are "<tenantId>:<name>".
  const counters = await db.collection("counters").deleteMany({ _id: { $regex: `^${tenantId}:` } });
  if (counters.deletedCount) deleted.counters = counters.deletedCount;
  return { deleted, kept_users: keepUserIds.length };
}

/** Re-checks status first: a restore between queueing and running wins. */
async function purgeTenant(tenantId, actor = null) {
  const tenant = await Tenant.findById(tenantId).select("name code status").lean();
  if (!tenant) return { skipped: "not_found" };
  if (tenant.status !== TENANT_STATUS.ARCHIVED) return { skipped: "not_archived" };
  if (await hostsSuperadmin(tenant._id)) throw new Error("Tenant holds a platform super admin account");

  const { db } = mongoose.connection;
  const files = await removeUploadedFiles(tenant._id);
  await removeFromSearch(tenant._id);
  const stock = await deleteStockByOwner(db, tenant._id);
  const { deleted, kept_users } = await deleteTenantRows(db, tenant._id);
  await db.collection("tenants").deleteOne({ _id: tenant._id });
  clearTenantStatusCache();

  const summary = { files, stock_rows: stock, deleted, kept_users };
  logger.info(`[tenant-purge] purged ${tenant._id} (${tenant.code})`, summary);
  await recordAudit({ actor, action: PLATFORM_AUDIT_ACTION.TENANT_PURGE, tenant, meta: summary });
  return summary;
}

/** Archived tenants whose grace period ended; one at a time, by design. */
async function sweepExpiredArchives(now = new Date()) {
  const cursor = Tenant.find({ status: TENANT_STATUS.ARCHIVED, delete_after: { $lte: now } })
    .select("_id")
    .lean()
    .cursor();
  let purged = 0;
  for await (const { _id } of cursor) {
    try {
      const result = await purgeTenant(_id, { email: "system (grace period ended)" });
      if (!result.skipped) purged++;
    } catch (err) {
      logger.error(`[tenant-purge] sweep: ${_id} failed: ${err.message}`);
    }
  }
  return { purged };
}

module.exports = { purgeTenant, sweepExpiredArchives };
