// services/order-search.service.test.js
// Orders list and payments search across every Customer column. Needs Mongo.

const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const mongoose = require("mongoose");
const config = require("../config");
const Order = require("../models/Order");
const Payment = require("../models/Payment");
const { fixtureId } = require("../testUtils/fixtureTenants");
const orderService = require("./order.service");
const paymentService = require("./payment.service");

const TENANT_ID = fixtureId();
const OTHER_TENANT_ID = fixtureId();
const orderIds = [];
const seq = () => String(Math.floor(Math.random() * 1e9)).padStart(9, "0");

async function makeOrder(customer, tenantId = TENANT_ID) {
  const order = await Order.create({
    tenant_id: tenantId,
    order_number: seq(),
    invoice_number: `INV${seq()}`,
    items: [{ product: fixtureId(), name: "Search test item", unit_price: 1000, quantity: 1, discount_amount: 0 }],
    customer: { name: "Nobody", email: null, phone: null, company_name: null, ...customer },
    delivery_method: "pickup",
    subtotal: 1000,
    shipping_cost: 0,
    tax_amount: 91,
    total: 1000,
    currency: "aud",
    channel: "manual",
    status: "pending_payment",
    payment_status: "pending_payment",
    fulfillment_status: "pending",
    guest_access_token: crypto.randomBytes(16).toString("hex"),
  });
  orderIds.push(order._id);
  return order;
}

let byBusiness, hubOnly, partsEmail, imelda, otherTenant;

const search = async (text) => {
  const { items } = await orderService.listOrders({ search: text, limit: 100 }, TENANT_ID);
  return items.map((o) => String(o._id)).sort();
};
const ids = (...orders) => orders.map((o) => String(o._id)).sort();

test.before(async () => {
  await mongoose.connect(config.mongoUri);
  byBusiness = await makeOrder({ name: "Jane Doe", email: "jane@example.com", company_name: "Parts Hub Australia" });
  hubOnly = await makeOrder({ name: "Hub Smith", email: "smith@example.com" });
  partsEmail = await makeOrder({ name: "Sam Lee", email: "parts.desk@example.com" });
  imelda = await makeOrder({ name: "Imelda Morse", email: "goxe@mailinator.com", company_name: "Morse Motors" });
  otherTenant = await makeOrder({ name: "Jane Doe", company_name: "Parts Hub Australia" }, OTHER_TENANT_ID);
});

test.after(async () => {
  await Payment.deleteMany({ order: { $in: orderIds } });
  await Order.deleteMany({ _id: { $in: orderIds } });
  await mongoose.disconnect();
});

test("business name is searchable, one word or the full name", async () => {
  assert.deepEqual(await search("Australia"), ids(byBusiness));
  assert.deepEqual(await search("Parts Hub Australia"), ids(byBusiness));
  assert.deepEqual(await search("morse motors"), ids(imelda));
});

test("every word must match, so a two-word business name doesn't widen", async () => {
  // "parts" alone hits an email and "hub" alone hits a name: neither counts.
  assert.deepEqual(await search("Parts Hub"), ids(byBusiness));
  assert.deepEqual(await search("parts"), ids(byBusiness, partsEmail));
  assert.deepEqual(await search("hub"), ids(byBusiness, hubOnly));
});

test("words can come from different columns", async () => {
  assert.deepEqual(await search("Imelda Motors"), ids(imelda));
  assert.deepEqual(await search("jane australia"), ids(byBusiness));
  assert.deepEqual(await search("Imelda Australia"), []);
});

test("customer name and email still match, case-insensitively", async () => {
  assert.deepEqual(await search("imelda morse"), ids(imelda));
  assert.deepEqual(await search("GOXE@MAILINATOR.COM"), ids(imelda));
  assert.deepEqual(await search("mailinator"), ids(imelda));
});

test("order and invoice numbers still match", async () => {
  assert.deepEqual(await search(imelda.order_number), ids(imelda));
  assert.deepEqual(await search(imelda.invoice_number), ids(imelda));
});

test("another tenant's orders never match", async () => {
  assert.ok(!(await search("Parts Hub Australia")).includes(String(otherTenant._id)));
});

test("regex characters are treated as text, and junk finds nothing", async () => {
  assert.deepEqual(await search("a+b(c"), []);
  assert.deepEqual(await search("zzqqxx"), []);
});

test("blank search applies no filter", async () => {
  const all = await search("   ");
  for (const o of [byBusiness, hubOnly, partsEmail, imelda]) assert.ok(all.includes(String(o._id)));
});

test("stats cards count the same orders as the list", async () => {
  const stats = await orderService.getOrderStats({ search: "Parts Hub" }, TENANT_ID);
  assert.equal(stats.totalRevenueCents, byBusiness.total);
  assert.equal(stats.pendingFulfillmentCount, 1);
  assert.equal(stats.unpaidCount, 1);
});

test("payments search finds payments by the order's business name", async () => {
  const payment = await Payment.create({
    tenant_id: TENANT_ID,
    order: byBusiness._id,
    provider: "manual",
    payment_method: "cash",
    amount: 1000,
    currency: "aud",
    status: "succeeded",
    paid_at: new Date(),
  });
  const { items } = await paymentService.listPayments({ search: "Parts Hub", limit: 100 }, TENANT_ID);
  assert.deepEqual(items.map((p) => String(p._id)), [String(payment._id)]);
});
