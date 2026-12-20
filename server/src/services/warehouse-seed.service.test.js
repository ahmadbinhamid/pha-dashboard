// services/warehouse-seed.service.test.js
// New and older stores both end up able to hold stock. Needs local Mongo.

const test = require("node:test");
const { before, after } = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const mongoose = require("mongoose");
const config = require("../config");
require("../models");
const Location = require("../models/Location");
const Product = require("../models/Product");
const Inventory = require("../models/Inventory");
const { trackFixtureTenant } = require("../testUtils/fixtureTenants");
const { registerTenantWithAdmin } = require("./tenant.service");
const { findMainWarehouse } = require("./location.service");
const { applyStockEntries, ensureInventoryForProduct } = require("./product.service");
const { seedMissingWarehouses } = require("./warehouse-seed.service");

const run = crypto.randomUUID().slice(0, 8);

before(() => mongoose.connect(config.mongoUri));
after(() => mongoose.disconnect());

async function store(label) {
  const { tenant } = await registerTenantWithAdmin({
    company_name: `Warehouse ${label} ${run}`,
    first_name: "Wes",
    last_name: "House",
    email: `warehouse-${label}-${run}@example.com`,
    password: "Correct-Horse-42",
  });
  trackFixtureTenant(tenant);
  return tenant._id;
}

const addProduct = (tenantId) =>
  Product.create({ tenant_id: tenantId, title: "Pad", slug: `pad-${run}`, price: 10, stock_control: true });
const stockOf = async (product) => (await Inventory.findOne({ product: product._id }).lean())?.stock_count;

test("a new store keeps the opening stock of its first product", async () => {
  const tenantId = await store("new");
  const product = await addProduct(tenantId);
  await ensureInventoryForProduct(product._id, null, tenantId);
  await applyStockEntries(product._id, [{ location_id: null, qty: 7 }], { tenantId });
  assert.equal(await stockOf(product), 7);
});

test("an older store without a warehouse is repaired once", async () => {
  const tenantId = await store("old");
  await Location.collection.deleteMany({ tenant_id: tenantId });
  const product = await addProduct(tenantId);

  const only = { name: `Warehouse old ${run}` };
  assert.equal(await seedMissingWarehouses(only), 1);
  assert.ok(await findMainWarehouse(tenantId));
  assert.equal(await stockOf(product), 0);
  assert.equal(await seedMissingWarehouses(only), 0);
  assert.equal(await Location.countDocuments({ tenant_id: tenantId }), 1);
});

test("a store that deleted its warehouse isn't given another", async () => {
  const tenantId = await store("gone");
  const warehouse = await Location.findOne({ tenant_id: tenantId });
  await warehouse.softDelete();
  assert.equal(await seedMissingWarehouses({ name: `Warehouse gone ${run}` }), 0);
});
