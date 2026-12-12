// services/payment-void.service.test.js
// Voiding a manual payment re-derives the order's status. Needs Mongo.

const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const mongoose = require("mongoose");
const config = require("../config");
const Order = require("../models/Order");
const Payment = require("../models/Payment");
const Refund = require("../models/Refund");
const { fixtureId } = require("../testUtils/fixtureTenants");
const orderService = require("./order.service");
const { voidManualPayment } = require("./payment-void.service");

const TENANT_ID = fixtureId();
const USER_ID = fixtureId();
const orderIds = [];

async function makeOrder(overrides = {}) {
  const suffix = crypto.randomUUID();
  const order = await Order.create({
    tenant_id: TENANT_ID,
    order_number: `TEST-VOID-${suffix}`,
    invoice_number: `TEST-VOID-INV-${suffix}`,
    items: [{ product: fixtureId(), name: "Void test item", unit_price: 1000, quantity: 1, discount_amount: 0 }],
    customer: { name: "Void Test", email: null, phone: null },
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
    ...overrides,
  });
  orderIds.push(order._id);
  return order;
}

const pay = (order, dollars) =>
  orderService.recordOrderPayment(order._id, { payment_method: "cash", amount: dollars }, TENANT_ID);
const lastPayment = (order) => Payment.findOne({ order: order._id }).sort({ created_at: -1 });
const voidIt = (order, payment, reason = "Recorded by mistake") =>
  voidManualPayment(order._id, payment._id, { reason, userId: USER_ID }, TENANT_ID);

async function rejectsWith(promise, status) {
  await assert.rejects(promise, (err) => err.status === status);
}

test.before(() => mongoose.connect(config.mongoUri));
test.after(async () => {
  await Promise.all([
    Payment.deleteMany({ order: { $in: orderIds } }),
    Refund.deleteMany({ order: { $in: orderIds } }),
    Order.deleteMany({ _id: { $in: orderIds } }),
  ]);
  await mongoose.disconnect();
});

test("voiding the only payment returns a paid order to pending payment", async () => {
  const order = await makeOrder();
  await pay(order, 10);
  const payment = await lastPayment(order);

  const voided = await voidIt(order, payment);
  assert.equal(voided.status, "voided");
  assert.equal(voided.void_reason, "Recorded by mistake");
  assert.equal(String(voided.voided_by), String(USER_ID));

  const fresh = await Order.findById(order._id);
  assert.equal(fresh.payment_status, "pending_payment");
  assert.equal(fresh.status, "pending_payment");
  assert.equal(fresh.payment, null);
  assert.equal(fresh.refund_lock_token, null, "the lock must be released");
});

test("voiding one of two payments leaves the order partially paid", async () => {
  const order = await makeOrder();
  await pay(order, 4);
  const first = await lastPayment(order);
  await pay(order, 6);
  const second = await lastPayment(order);

  await voidIt(order, second);
  const fresh = await Order.findById(order._id);
  assert.equal(fresh.payment_status, "partially_paid");
  assert.equal(String(fresh.payment), String(first._id));
});

test("a voided payment can't be voided again", async () => {
  const order = await makeOrder();
  await pay(order, 10);
  const payment = await lastPayment(order);
  await voidIt(order, payment);
  await rejectsWith(voidIt(order, payment), 409);
});

test("a payment with a live refund against it is refused", async () => {
  const order = await makeOrder();
  await pay(order, 10);
  const payment = await lastPayment(order);
  await Refund.collection.insertOne({
    tenant_id: TENANT_ID,
    order: order._id,
    payment: payment._id,
    payment_allocations: [],
    lines: [],
    amount: 500,
    status: "succeeded",
  });
  await rejectsWith(voidIt(order, payment), 409);
  assert.equal((await Payment.findById(payment._id)).status, "succeeded");
});

test("non-manual payments and wrong orders are refused", async () => {
  const order = await makeOrder();
  const stripePayment = await Payment.create({
    tenant_id: TENANT_ID,
    order: order._id,
    provider: "stripe",
    stripe_payment_intent_id: `pi_test_${crypto.randomUUID()}`,
    amount: 1000,
    currency: "aud",
    status: "succeeded",
  });
  await rejectsWith(voidIt(order, stripePayment), 400);

  const other = await makeOrder();
  await rejectsWith(voidIt(other, stripePayment), 404);
});

test("a fulfilled but unpaid order takes a payment and stays fulfilled", async () => {
  const order = await makeOrder({ status: "fulfilled", fulfillment_status: "completed" });
  const paid = await pay(order, 10);
  assert.equal(paid.payment_status, "paid");
  assert.equal(paid.status, "fulfilled");

  await voidIt(order, await lastPayment(order));
  const fresh = await Order.findById(order._id);
  assert.equal(fresh.payment_status, "pending_payment");
  await pay(fresh, 10);
});
