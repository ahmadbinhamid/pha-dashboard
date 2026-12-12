// services/order-payability.test.js
// Every pay path keys off payment_status, never legacy status. Needs Mongo.

const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const mongoose = require("mongoose");
const config = require("../config");
const Order = require("../models/Order");
const Payment = require("../models/Payment");
const Customer = require("../models/Customer");
const StripeProcessedEvent = require("../models/StripeProcessedEvent");
const { fixtureId } = require("../testUtils/fixtureTenants");
const orderService = require("./order.service");
const customerService = require("./customer.service");
const dashboardService = require("./dashboard.service");
const { voidManualPayment } = require("./payment-void.service");
const { createPaymentLinkForOrder, createPaymentIntentForOrder } = require("./stripe/stripe.payment.service");
const { handleEvent } = require("./stripe/stripe.webhook.service");

const TENANT_ID = fixtureId();
const TOTAL = 21700;
const orderIds = [];
const eventIds = [];

// [payment_status, fulfillment_status, legacy status, owes money?]
const CASES = [
  ["pending_payment", "pending", "pending_payment", true],
  ["partially_paid", "pending", "partially_paid", true],
  ["pending_payment", "processing", "pending_payment", true],
  ["pending_payment", "on_hold", "pending_payment", true],
  ["pending_payment", "completed", "fulfilled", true],
  ["partially_paid", "completed", "fulfilled", true],
  ["paid", "pending", "paid", false],
  ["paid", "completed", "fulfilled", false],
  ["pending_payment", "cancelled", "cancelled", false],
  ["partially_paid", "cancelled", "cancelled", false],
  ["refunded", "pending", "refunded", false],
  ["partially_refunded", "completed", "partially_refunded", false],
];
const label = ([pay, ful]) => `${pay} + ${ful}`;

async function makeOrder({ payment_status, fulfillment_status, status, ...extra }) {
  const suffix = crypto.randomUUID();
  const order = await Order.create({
    tenant_id: TENANT_ID,
    order_number: `TEST-PAY-${suffix}`,
    invoice_number: `TEST-PAY-INV-${suffix}`,
    items: [{ product: fixtureId(), name: "Pay test item", unit_price: TOTAL, quantity: 1, discount_amount: 0 }],
    customer: { name: "Pay Test", email: null, phone: null },
    delivery_method: "pickup",
    subtotal: TOTAL,
    shipping_cost: 0,
    tax_amount: 1973,
    total: TOTAL,
    currency: "aud",
    channel: "manual",
    status,
    payment_status,
    fulfillment_status,
    guest_access_token: crypto.randomBytes(16).toString("hex"),
    ...extra,
  });
  orderIds.push(order._id);
  return order;
}

const caseOrder = ([payment_status, fulfillment_status, status], extra) =>
  makeOrder({ payment_status, fulfillment_status, status, ...extra });

// A real cash payment, so totals agree with the order's payment_status.
async function seedCash(order, cents) {
  return Payment.create({
    tenant_id: TENANT_ID,
    order: order._id,
    provider: "manual",
    payment_method: "cash",
    amount: cents,
    currency: "aud",
    status: "succeeded",
    paid_at: new Date(),
  });
}

const pay = (order, dollars) =>
  orderService.recordOrderPayment(order._id, { payment_method: "cash", amount: dollars }, TENANT_ID);
const fresh = (order) => Order.findById(order._id).select("+guest_access_token");

async function rejectsWith(promise, status, pattern) {
  await assert.rejects(promise, (err) => {
    assert.equal(err.status, status, err.message);
    if (pattern) assert.match(err.message, pattern);
    return true;
  });
}

// A Stripe success the webhook replays without calling Stripe again.
async function stripeSucceeded(order, cents) {
  const intentId = `pi_test_${crypto.randomUUID()}`;
  await Payment.create({
    tenant_id: TENANT_ID,
    order: order._id,
    provider: "stripe",
    stripe_payment_intent_id: intentId,
    amount: cents,
    currency: "aud",
    status: "succeeded",
    paid_at: new Date(),
  });
  const eventId = `evt_test_${crypto.randomUUID()}`;
  eventIds.push(eventId);
  await handleEvent({ id: eventId, type: "payment_intent.succeeded", data: { object: { id: intentId } } }, TENANT_ID);
  return fresh(order);
}

test.before(() => mongoose.connect(config.mongoUri));
test.after(async () => {
  await Promise.all([
    Payment.deleteMany({ order: { $in: orderIds } }),
    Order.deleteMany({ _id: { $in: orderIds } }),
    Customer.deleteMany({ tenant_id: TENANT_ID }),
    StripeProcessedEvent.deleteMany({ stripe_event_id: { $in: eventIds } }),
  ]);
  await mongoose.disconnect();
});

test("payment link: allowed exactly when money is owed", async (t) => {
  for (const c of CASES) {
    await t.test(label(c), async () => {
      const order = await caseOrder(c);
      if (c[3]) {
        const { url } = createPaymentLinkForOrder(order, {});
        assert.match(url, new RegExp(`/pay/${order._id}\\?token=`));
      } else {
        assert.throws(() => createPaymentLinkForOrder(order, {}), /can no longer be paid/);
      }
    });
  }
});

test("pay page intent: passes the gate exactly when money is owed", async (t) => {
  for (const c of CASES) {
    await t.test(label(c), async () => {
      const order = await caseOrder(c);
      // The fixture tenant has no Stripe keys: that error proves the gate passed.
      const expected = c[3] ? /not added its Stripe keys/ : /can no longer be paid/;
      await rejectsWith(createPaymentIntentForOrder(order), 409, expected);
    });
  }
});

test("record payment: allowed exactly when money is owed", async (t) => {
  for (const c of CASES) {
    await t.test(label(c), async () => {
      const order = await caseOrder(c);
      if (c[0] === "partially_paid") await seedCash(order, 5000);
      if (c[3]) {
        const updated = await pay(order, 1);
        assert.equal(updated.payment_status, "partially_paid");
        const expectedStatus = c[1] === "completed" ? "fulfilled" : "partially_paid";
        assert.equal(updated.status, expectedStatus);
      } else {
        const message = c[1] === "cancelled" ? /cancelled order/ : /no outstanding balance/;
        await rejectsWith(pay(order, 1), 409, message);
      }
    });
  }
});

test("record payment: paying a fulfilled order in full keeps it fulfilled", async () => {
  const order = await caseOrder(CASES[4]);
  const updated = await pay(order, TOTAL / 100);
  assert.equal(updated.payment_status, "paid");
  assert.equal(updated.status, "fulfilled");
  await rejectsWith(pay(await fresh(order), 1), 409, /no outstanding balance/);
});

test("record payment: amount limits hold on a fulfilled order", async () => {
  const order = await caseOrder(CASES[5]);
  await seedCash(order, 5000);
  const remaining = (TOTAL - 5000) / 100;
  await rejectsWith(pay(order, remaining + 0.01), 400, /Amount must be between/);
  await rejectsWith(pay(order, 0), 400, /Amount must be between/);
  const updated = await pay(order, remaining);
  assert.equal(updated.payment_status, "paid");
  assert.equal(updated.status, "fulfilled");
});

test("record payment: storefront and eBay orders are still refused", async () => {
  for (const channel of ["storefront", "ebay"]) {
    const order = await caseOrder(CASES[0], { channel });
    await rejectsWith(pay(order, 1), 400, /Only manual orders/);
  }
});

test("Stripe success webhook: status follows fulfilment", async (t) => {
  await t.test("fulfilled order paid in full stays fulfilled", async () => {
    const order = await stripeSucceeded(await caseOrder(CASES[4]), TOTAL);
    assert.equal(order.payment_status, "paid");
    assert.equal(order.status, "fulfilled");
  });
  await t.test("fulfilled order part paid stays fulfilled", async () => {
    const order = await stripeSucceeded(await caseOrder(CASES[4]), 1000);
    assert.equal(order.payment_status, "partially_paid");
    assert.equal(order.status, "fulfilled");
  });
  await t.test("unfulfilled order paid in full becomes paid", async () => {
    const order = await stripeSucceeded(await caseOrder(CASES[0]), TOTAL);
    assert.equal(order.payment_status, "paid");
    assert.equal(order.status, "paid");
  });
  await t.test("unfulfilled deposit leaves it partially paid", async () => {
    const order = await stripeSucceeded(await caseOrder(CASES[0]), 1000);
    assert.equal(order.payment_status, "partially_paid");
    assert.equal(order.status, "partially_paid");
  });
  await t.test("money landing on a cancelled order keeps it cancelled", async () => {
    const order = await stripeSucceeded(await caseOrder(CASES[8]), TOTAL);
    assert.equal(order.payment_status, "paid");
    assert.equal(order.status, "cancelled");
  });
  await t.test("a cash deposit plus a Stripe balance pays it in full", async () => {
    const start = await caseOrder(CASES[4]);
    await pay(start, 50);
    const order = await stripeSucceeded(start, TOTAL - 5000);
    assert.equal(order.payment_status, "paid");
    assert.equal(order.status, "fulfilled");
  });
});

test("void on a fulfilled order: owes again, stays fulfilled, can be re-paid", async () => {
  const order = await caseOrder(CASES[4]);
  await pay(order, TOTAL / 100);
  const payment = await Payment.findOne({ order: order._id, provider: "manual" });

  await voidManualPayment(order._id, payment._id, { reason: "Wrong order", userId: null }, TENANT_ID);
  const afterVoid = await fresh(order);
  assert.equal(afterVoid.payment_status, "pending_payment");
  assert.equal(afterVoid.status, "fulfilled");
  assert.equal(afterVoid.payment, null);

  assert.ok(createPaymentLinkForOrder(afterVoid, {}).url);
  const repaid = await pay(afterVoid, TOTAL / 100);
  assert.equal(repaid.payment_status, "paid");
  assert.equal(repaid.status, "fulfilled");
});

test("void one of two payments on a fulfilled order leaves it part paid", async () => {
  const order = await caseOrder(CASES[4]);
  await pay(order, 100);
  await pay(order, (TOTAL - 10000) / 100);
  const latest = await Payment.findOne({ order: order._id }).sort({ created_at: -1 });

  await voidManualPayment(order._id, latest._id, { reason: "Typo", userId: null }, TENANT_ID);
  const after = await fresh(order);
  assert.equal(after.payment_status, "partially_paid");
  assert.equal(after.status, "fulfilled");
  await rejectsWith(pay(after, (TOTAL - 10000) / 100 + 0.01), 400, /Amount must be between/);
});

test("dashboard pending orders: counts exactly the orders that owe money", async () => {
  const before = (await dashboardService.getStats(TENANT_ID)).pendingOrdersCount;
  for (const c of CASES) await caseOrder(c);
  // Abandoned storefront checkout: never counted, as before.
  await caseOrder(CASES[0], { channel: "storefront" });
  const after = (await dashboardService.getStats(TENANT_ID)).pendingOrdersCount;
  assert.equal(after - before, CASES.filter((c) => c[3]).length);
});

test("customer outstanding invoices: counts exactly the orders that owe money", async () => {
  const { insertedId: customerId } = await Customer.collection.insertOne({
    tenant_id: TENANT_ID,
    name: "Outstanding Test",
    source: "manual",
    deleted_at: null,
    created_at: new Date(),
  });
  for (const c of CASES) await caseOrder(c, { customer_id: customerId });
  const owing = CASES.filter((c) => c[3]).length;

  const detail = await customerService.getCustomerById(customerId, TENANT_ID);
  assert.equal(detail.outstanding_invoices.length, owing);
  assert.ok(detail.outstanding_invoices.every((o) => ["pending_payment", "partially_paid"].includes(o.payment_status)));
  assert.ok(detail.outstanding_invoices.every((o) => o.fulfillment_status !== "cancelled"));

  const { items } = await customerService.listCustomers({ search: "Outstanding Test" }, TENANT_ID);
  const row = items.find((c) => String(c._id) === String(customerId));
  assert.equal(row.outstanding_invoices_count, owing);
  assert.equal(row.orders_count, CASES.length);
});
