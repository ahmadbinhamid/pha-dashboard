// services/campaign/segment.service.test.js
// Segments: retail vs trade, purchase history, categories, consent only.

const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const config = require("../../config");
const { fixtureId } = require("../../testUtils/fixtureTenants");
const Customer = require("../../models/Customer");
const Order = require("../../models/Order");
const Product = require("../../models/Product");
const { cursorSegmentEmails } = require("./segment.service");
const contactService = require("./contact.service");

const TENANT = fixtureId();
const BUSINESS = fixtureId();
const BRAKES = fixtureId();
const LIGHTS = fixtureId();
const BRAKE_PAD = fixtureId();
const BULB = fixtureId();

async function emailsOf(segment) {
  const out = [];
  for await (const chunk of cursorSegmentEmails(TENANT, segment)) out.push(...chunk);
  return out.sort();
}

let orderSeq = 0;

// Raw inserts: these tests are about the query, not order validation.
function order(email, { total = 5000, product = BRAKE_PAD, channel = "storefront", business = null, daysAgo = 1, ...rest } = {}) {
  orderSeq += 1;
  return {
    tenant_id: TENANT,
    order_number: orderSeq,
    invoice_number: orderSeq,
    channel,
    customer: { email },
    business_id: business,
    items: [{ product, quantity: 1, unit_price: total, name: "x" }],
    total,
    status: "paid",
    payment_status: "paid",
    fulfillment_status: "completed",
    created_at: new Date(Date.now() - daysAgo * 86400000),
    deleted_at: null,
    ...rest,
  };
}

test.before(async () => {
  await mongoose.connect(config.mongoUri);
  await Customer.collection.insertMany([
    { tenant_id: TENANT, name: "Rita", email: "retail@example.com", business_id: null, deleted_at: null },
    { tenant_id: TENANT, name: "Wes", email: "trade@example.com", business_id: BUSINESS, deleted_at: null },
  ]);
  await Product.collection.insertMany([
    { _id: BRAKE_PAD, tenant_id: TENANT, slug: "pad", categories: [BRAKES], deleted_at: null },
    { _id: BULB, tenant_id: TENANT, slug: "bulb", categories: [LIGHTS], deleted_at: null },
  ]);
  await Order.collection.insertMany([
    order("big@example.com", { total: 30000 }),
    order("big@example.com", { total: 20000 }),
    order("small@example.com", { total: 1000, product: BULB }),
    order("Trade@Example.com", { business: BUSINESS }),
    order("old@example.com", { daysAgo: 400 }),
    order("ebay@example.com", { channel: "ebay" }),
    order("cancelled@example.com", { status: "cancelled", fulfillment_status: "cancelled" }),
    order("abandoned@example.com", { payment_status: "pending_payment" }),
  ]);
});
test.after(() => mongoose.disconnect());

test("retail and wholesale split on the trade account", async () => {
  assert.deepEqual(await emailsOf({ customer_type: "retail" }), ["retail@example.com"]);
  assert.deepEqual(await emailsOf({ customer_type: "wholesale" }), ["trade@example.com"]);
  assert.deepEqual(await emailsOf({ business_ids: [String(BUSINESS)] }), ["trade@example.com"]);
});

test("purchase history skips eBay, cancelled, abandoned and old orders", async () => {
  const recent = await emailsOf({ purchased_within_days: 90 });
  assert.deepEqual(recent, ["big@example.com", "small@example.com", "trade@example.com"]);
});

test("spend and order count are totals per buyer", async () => {
  assert.deepEqual(await emailsOf({ min_spend: 400 }), ["big@example.com"]);
  assert.deepEqual(await emailsOf({ min_orders: 2 }), ["big@example.com"]);
});

test("category matches buyers of that category only", async () => {
  assert.deepEqual(await emailsOf({ category_ids: [String(LIGHTS)] }), ["small@example.com"]);
  const brakes = await emailsOf({ category_ids: [String(BRAKES)], customer_type: "retail", purchased_within_days: 90 });
  assert.deepEqual(brakes, ["big@example.com"]);
});

test("only subscribed contacts in the segment are counted", async () => {
  await contactService.importContacts(TENANT, [{ email: "big@example.com" }, { email: "small@example.com" }]);
  const audience = { type: "segment", segment: { purchased_within_days: 90 } };
  assert.equal(await contactService.countAudience(TENANT, audience), 2);
  await contactService.optOutEmail(TENANT, "small@example.com");
  assert.equal(await contactService.countAudience(TENANT, audience), 1);
  const ids = [];
  for await (const { _id } of contactService.cursorAudienceIds(TENANT, audience)) ids.push(_id);
  assert.equal(ids.length, 1);
});
