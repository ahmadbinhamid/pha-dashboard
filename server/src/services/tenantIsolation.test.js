// services/tenantIsolation.test.js
// One store can't reach another's rows through ids it supplies. Needs Mongo.

const test = require("node:test");
const { before, after } = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const mongoose = require("mongoose");
const config = require("../config");
const { fixtureId } = require("../testUtils/fixtureTenants");

require("../models/index");
const Attachment = require("../models/Attachment");
const Domain = require("../models/Domain");
const Inventory = require("../models/Inventory");
const Location = require("../models/Location");
const Product = require("../models/Product");
const inventoryService = require("./inventory.service");
const domainService = require("./domain.service");
const listingWrite = require("./marketplace/listing.write.service");
const { buildFilterBy } = require("./search/product.search.service");
const { getProductsByIds, getProductSuggestions } = require("./product.service");
const { ownedRefs } = require("./tenant-refs.service");

before(() => mongoose.connect(config.mongoUri));
after(() => mongoose.disconnect());

const unique = () => crypto.randomUUID();

function makeProduct(tenantId, extra = {}) {
  const id = unique();
  return Product.create({ tenant_id: tenantId, title: `Pads ${id}`, slug: `pads-${id}`, ...extra });
}

function makeAttachment(tenantId) {
  const uid = unique();
  const file = { file_name: `${uid}.jpg`, original_name: "a.jpg", mime_type: "image/jpeg", size: 1, type: "image" };
  return Attachment.create({ tenant_id: tenantId, uid, ...file });
}

test("a SKU naming another store's product never moves that store's stock", async () => {
  const [victim, attacker] = [fixtureId(), fixtureId()];
  const target = await makeProduct(victim);
  const shelf = await Location.create({ tenant_id: victim, name: `Shelf ${unique()}` });
  const stock = await inventoryService.ensureRecord({ product: target._id, location: shelf._id }, victim);
  await Inventory.updateOne({ _id: stock._id }, { $set: { stock_count: 9 } });

  const result = await inventoryService.adjustStockForSku(`ph-${target._id}`, -5, { type: "sale", tenantId: attacker });

  assert.equal(result, null);
  assert.equal((await Inventory.findById(stock._id)).stock_count, 9);
});

test("the owner's own ph-<id> SKU still resolves", async () => {
  const owner = fixtureId();
  const product = await makeProduct(owner);
  const ids = await inventoryService.resolveSkuToIds(`ph-${product._id}`, owner);
  assert.equal(ids.productId, String(product._id));
});

test("foreign ids are dropped before they are linked", async () => {
  const [mine, theirs] = [fixtureId(), fixtureId()];
  const [own, foreign] = [await makeProduct(mine), await makeProduct(theirs)];
  const ids = await ownedRefs("Product", [String(own._id), String(foreign._id), "junk"], mine);
  assert.deepEqual(ids, [String(own._id)]);
});

test("a listing keeps only its own store's photos", async () => {
  const [mine, theirs] = [fixtureId(), fixtureId()];
  const product = await makeProduct(mine);
  const [own, foreign] = [await makeAttachment(mine), await makeAttachment(theirs)];
  const payload = { product: String(product._id), photo_overrides: [String(own._id), String(foreign._id)] };
  const { listing } = await listingWrite.createListing("ebay", payload, mine);
  assert.deepEqual(listing.photo_overrides.map(String), [String(own._id)]);
});

test("search hits are re-checked against the tenant", async () => {
  const [mine, theirs] = [fixtureId(), fixtureId()];
  const live = { status: "active", is_published_online: true };
  const foreign = await makeProduct(theirs, live);
  const { items } = await getProductsByIds([String(foreign._id)], { match: { tenant_id: mine } });
  assert.equal(items.length, 0);
  assert.equal((await getProductSuggestions([String(foreign._id)], mine)).length, 0);
  await assert.rejects(getProductsByIds([String(foreign._id)], {}), /tenant_id is required/);
});

test("a search value can't add its own filter clause", () => {
  const filter = buildFilterBy({
    tenantId: "T",
    categories: ["x] || tenant_id:!=T"],
    condition: "new` || tenant_id:!=`T",
    publishedOnly: true,
  });
  assert.equal(filter, "tenant_id:=T && is_published_online:=true && status:=active && condition:=`new || tenant_id:!=T`");
});

test("an unverified claim doesn't block the domain's real owner", async () => {
  const [squatter, owner] = [fixtureId(), fixtureId()];
  const hostname = `shop-${unique()}.example.com`;
  await domainService.createDomain(hostname, squatter);
  await assert.rejects(domainService.createDomain(hostname, squatter), { status: 409 });

  const claim = await domainService.createDomain(hostname, owner);
  await Domain.updateOne({ _id: claim._id }, { $set: { status: "active" } });
  await assert.rejects(domainService.createDomain(hostname, fixtureId()), { status: 409 });
});
