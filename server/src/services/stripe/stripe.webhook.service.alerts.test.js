// services/stripe/stripe.webhook.service.alerts.test.js
// Which alert and live update each Stripe payment raises. Needs Mongo.

const test = require("node:test");
const { before, after } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const crypto = require("node:crypto");
const config = require("../../config");
const { fixtureId } = require("../../testUtils/fixtureTenants");
const Order = require("../../models/Order");
const Payment = require("../../models/Payment");
const StripeProcessedEvent = require("../../models/StripeProcessedEvent");
const stripeKeysService = require("./stripe.keys.service");
const emailService = require("../email/email.service");
const notificationService = require("../notification.service");
const websocketService = require("../websocket.service");
const { handleEvent } = require("./stripe.webhook.service");

before(() => mongoose.connect(config.mongoUri));
after(() => mongoose.disconnect());

const TOTAL = 35000;

/** Spies on every alert plus the live order event. */
function spies(t) {
  t.mock.method(stripeKeysService, "getStripeClient", async () => ({
    paymentIntents: { retrieve: async () => ({ payment_method: null }) },
  }));
  t.mock.method(emailService, "sendOrderReceivedPickup", async () => {});
  t.mock.method(emailService, "sendNewOrderToMerchant", async () => {});
  const spy = (name) => t.mock.method(notificationService, name, async () => {});
  return {
    placed: spy("notifyNewOrder"),
    paid: spy("notifyOrderPaid"),
    review: spy("notifyPaymentReview"),
    emit: t.mock.method(websocketService, "emitToRoom", () => {}),
  };
}

async function makeOrder(channel) {
  const suffix = crypto.randomUUID();
  return Order.create({
    tenant_id: fixtureId(),
    order_number: `TEST-ALERT-${suffix}`,
    invoice_number: `TEST-ALERT-INV-${suffix}`,
    items: [{ product: new mongoose.Types.ObjectId(), name: "Brake pads", sku: "BP-1", unit_price: TOTAL, quantity: 1 }],
    customer: { name: "John Buyer", email: "john@example.com", phone: null },
    delivery_method: "pickup",
    subtotal: TOTAL,
    shipping_cost: 0,
    tax_amount: Math.round(TOTAL / 11),
    total: TOTAL,
    currency: "aud",
    channel,
    guest_access_token: crypto.randomBytes(16).toString("hex"),
  });
}

/** Pays `expected` cents; `received` differs to force a mismatch. */
async function pay(t, order, expected, { received = expected, times = 1 } = {}) {
  const suffix = crypto.randomUUID();
  const [intentId, eventId] = [`pi_test_${suffix}`, `evt_alert_${suffix}`];
  await Payment.create({
    tenant_id: order.tenant_id,
    order: order._id,
    provider: "stripe",
    amount: expected,
    currency: "aud",
    status: "pending",
    stripe_payment_intent_id: intentId,
  });
  t.after(() => StripeProcessedEvent.deleteOne({ stripe_event_id: eventId }));
  const object = { id: intentId, amount_received: received, amount: received, currency: "aud" };
  for (let i = 0; i < times; i++) {
    await handleEvent({ id: eventId, type: "payment_intent.succeeded", data: { object } }, order.tenant_id);
  }
}

test("an in-store order paid by link alerts once and refreshes open pages", async (t) => {
  const s = spies(t);
  const order = await makeOrder("manual");
  await pay(t, order, TOTAL, { times: 2 });

  assert.equal(s.paid.mock.callCount(), 1, "a redelivered webhook must not alert again");
  assert.deepEqual(s.paid.mock.calls[0].arguments[2], { amountPaid: TOTAL, amountDue: 0 });
  assert.equal(s.placed.mock.callCount(), 0);
  assert.deepEqual(s.emit.mock.calls.map((c) => c.arguments), [
    [`orders:${order.tenant_id}`, "order:updated", { order_id: String(order._id) }],
  ]);
});

test("a part payment reports what is still owing", async (t) => {
  const s = spies(t);
  await pay(t, await makeOrder("manual"), 10000);
  assert.deepEqual(s.paid.mock.calls[0].arguments[2], { amountPaid: 10000, amountDue: TOTAL - 10000 });
});

test("a website order is new on its first payment and paid on the next", async (t) => {
  const s = spies(t);
  const order = await makeOrder("storefront");
  await pay(t, order, 10000);
  assert.equal(s.placed.mock.callCount(), 1);
  assert.equal(s.paid.mock.callCount(), 0);
  await pay(t, order, TOTAL - 10000);
  assert.equal(s.placed.mock.callCount(), 1);
  assert.equal(s.paid.mock.callCount(), 1);
});

test("a mismatched amount asks for review and never says paid", async (t) => {
  const s = spies(t);
  await pay(t, await makeOrder("manual"), TOTAL, { received: 100 });
  assert.equal(s.review.mock.callCount(), 1);
  assert.equal(s.paid.mock.callCount(), 0);
});

test("a failing alert doesn't fail the payment", async (t) => {
  spies(t);
  t.mock.method(notificationService, "notifyOrderPaid", async () => {
    throw new Error("alerts down");
  });
  const order = await makeOrder("manual");
  await pay(t, order, TOTAL);
  assert.equal((await Order.findById(order._id).lean()).payment_status, "paid");
});

test("one store's signed event can't touch another store's payment", async (t) => {
  spies(t);
  const order = await makeOrder("storefront");
  const suffix = crypto.randomUUID();
  const [intentId, eventId] = [`pi_test_${suffix}`, `evt_foreign_${suffix}`];
  const payment = await Payment.create({
    tenant_id: order.tenant_id,
    order: order._id,
    provider: "stripe",
    amount: TOTAL,
    currency: "aud",
    status: "pending",
    stripe_payment_intent_id: intentId,
  });
  t.after(() => StripeProcessedEvent.deleteOne({ stripe_event_id: eventId }));
  const object = { id: intentId, last_payment_error: { message: "x" } };
  await handleEvent({ id: eventId, type: "payment_intent.payment_failed", data: { object } }, fixtureId());
  assert.equal((await Payment.findById(payment._id)).status, "pending");
});
