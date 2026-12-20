// services/chat/chat-stock.service.test.js
// Stock links in chat: only a store's own live, in-stock listings resolve.

const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const mongoose = require("mongoose");
const config = require("../../config");
const { fixtureId } = require("../../testUtils/fixtureTenants");
require("../../models");
const Product = require("../../models/Product");
const Location = require("../../models/Location");
const Inventory = require("../../models/Inventory");
const chatStock = require("./chat-stock.service");
const { STOCK_SHARE_BLOCK } = require("../../constants/chat.constants");

const SHOP_A = fixtureId();
const SHOP_B = fixtureId();
const RUN = crypto.randomUUID().slice(0, 8).toUpperCase();

/** A product with stock at one location; fields override the defaults. */
async function stock(tenantId, sku, { qty = 2, ...fields } = {}) {
  const product = await Product.create({
    tenant_id: tenantId,
    title: `Hilux door ${sku}`,
    slug: `hilux-door-${sku.toLowerCase()}`,
    sku,
    status: "active",
    is_published_online: true,
    vehicle: { make: "Toyota", model: "Hilux", year_from: 2015, year_to: 2018 },
    ...fields,
  });
  const location = await Location.create({ tenant_id: tenantId, name: `Yard ${sku}` });
  await Inventory.create({ tenant_id: tenantId, product: product._id, variant: null, location: location._id, stock_count: qty });
  return product;
}

let live;
let draft;
let hidden;
let soldOut;
let foreign;

test.before(async () => {
  await mongoose.connect(config.mongoUri);
  [live, draft, hidden, soldOut, foreign] = await Promise.all([
    stock(SHOP_A, `L${RUN}`),
    stock(SHOP_A, `D${RUN}`, { status: "draft" }),
    stock(SHOP_A, `H${RUN}`, { is_published_online: false }),
    stock(SHOP_A, `S${RUN}`, { qty: 0 }),
    stock(SHOP_B, `F${RUN}`),
  ]);
});
test.after(() => mongoose.disconnect());

test("stock with no vehicle can be found and shared", async () => {
  const product = await stock(SHOP_A, `N${RUN}`, { vehicle: null });
  const [found] = await chatStock.searchStock(SHOP_A, `N${RUN}`);
  assert.equal(found.sku, `N${RUN}`);
  assert.equal(found.year, null);
  const [link] = await chatStock.resolveStockLinks(SHOP_A, [product._id]);
  assert.equal(link.subtitle, `N${RUN}`);
});

test("search finds the stock number first and says why items can't be shared", async () => {
  const results = await chatStock.searchStock(SHOP_A, `L${RUN}`);
  assert.equal(results[0].sku, `L${RUN}`);
  assert.equal(results[0].shareable, true);
  assert.equal(results[0].make, "Toyota");
  assert.equal(results[0].year, "2015–2018");

  const sold = (await chatStock.searchStock(SHOP_A, `S${RUN}`)).find((r) => r.sku === `S${RUN}`);
  assert.equal(sold.share_block, STOCK_SHARE_BLOCK.OUT_OF_STOCK);
  assert.equal((await chatStock.searchStock(SHOP_A, `F${RUN}`)).length, 0);
});

test("a live item resolves to its public storefront product link", async () => {
  const [link] = await chatStock.resolveStockLinks(SHOP_A, [String(live._id)]);
  assert.equal(link.title, live.title);
  assert.match(link.url, new RegExp(`/product/${live.slug}$`));
  assert.ok(!/\/api\/|localhost:7001/.test(link.url));
  assert.match(link.subtitle, /Toyota Hilux/);
});

test("draft, unpublished and sold-out items are refused with a reason", async () => {
  for (const p of [draft, hidden, soldOut]) {
    await assert.rejects(chatStock.resolveStockLinks(SHOP_A, [String(p._id)]), (e) => e.status === 422);
  }
});

test("another store's stock is never linked", async () => {
  await assert.rejects(chatStock.resolveStockLinks(SHOP_A, [String(foreign._id)]), (e) => e.status === 404);
});
