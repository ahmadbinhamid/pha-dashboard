// services/warehouse-seed.service.js
// Every store needs a Main Warehouse; without one its stock can't be saved.

const Tenant = require("../models/Tenant");
const Location = require("../models/Location");
const Product = require("../models/Product");
const ProductVariant = require("../models/ProductVariant");
const Inventory = require("../models/Inventory");
const { logger } = require("../loaders/logging");
const { MAIN_WAREHOUSE_NAME, WAREHOUSE_SEED_BATCH } = require("../constants/inventory.constants");

/** Idempotent; tenant id doubles as _id so parallel starts add only one. */
async function seedMainWarehouse(tenantId) {
  await Location.updateOne(
    { _id: tenantId },
    { $setOnInsert: { tenant_id: tenantId, name: MAIN_WAREHOUSE_NAME } },
    { upsert: true },
  );
  return tenantId;
}

async function upsertStockRows(rows) {
  if (!rows.length) return;
  await Inventory.bulkWrite(
    rows.map((row) => ({ updateOne: { filter: row, update: { $setOnInsert: row }, upsert: true } })),
    { ordered: false },
  );
}

/** Zero-stock rows for items added while the store had no warehouse. */
async function seedStockRows(tenantId, location) {
  const tracked = { tenant_id: tenantId, stock_control: true };
  const variantProducts = await Product.distinct("_id", { ...tracked, has_variants: true });
  const sources = [
    [Product.find({ ...tracked, has_variants: { $ne: true } }).select("_id"), (p) => ({ product: p._id, variant: null })],
    [
      ProductVariant.find({ tenant_id: tenantId, product: { $in: variantProducts } }).select("product"),
      (v) => ({ product: v.product, variant: v._id }),
    ],
  ];
  for (const [query, toItem] of sources) {
    let batch = [];
    for await (const doc of query.lean().cursor()) {
      batch.push({ ...toItem(doc), tenant_id: tenantId, location });
      if (batch.length < WAREHOUSE_SEED_BATCH) continue;
      await upsertStockRows(batch);
      batch = [];
    }
    await upsertStockRows(batch);
  }
}

/** Startup repair for stores created before new ones were given a warehouse. */
async function seedMissingWarehouses(filter = {}) {
  // Raw collection: a store that deleted its locations isn't a missing one.
  const withLocation = await Location.collection.distinct("tenant_id");
  const tenants = await Tenant.find({ ...filter, _id: { $nin: withLocation } }).select("_id").lean();
  for (const { _id } of tenants) {
    await seedMainWarehouse(_id);
    await seedStockRows(_id, _id);
  }
  if (tenants.length) logger.info({ message: `Main Warehouse added to ${tenants.length} store(s)` });
  return tenants.length;
}

module.exports = { seedMainWarehouse, seedMissingWarehouses };
