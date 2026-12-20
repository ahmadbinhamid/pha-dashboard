// services/one-time-discount.service.test.js
// One-time codes end to end against Mongo: issue, price, hold, redeem, release.

const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const config = require("../config");
const { fixtureId } = require("../testUtils/fixtureTenants");
require("../models");
const OneTimeDiscount = require("../models/OneTimeDiscount");
const emailService = require("./email/email.service");
const oneTime = require("./one-time-discount.service");
const checkout = require("./one-time-discount-checkout.service");
const { resolveCheckoutDiscount, releaseOrderDiscounts } = require("./discount-pricing.service");
const { ONE_TIME_DISCOUNT_STATUS: STATUS, ONE_TIME_DISCOUNT_EVENT: EVENT } = require("../constants/discount.constants");

const SHOP_A = fixtureId();
const SHOP_B = fixtureId();
const STAFF = { _id: new mongoose.Types.ObjectId() };
const CART = [{ product_id: new mongoose.Types.ObjectId(), unit_price: 60_000, quantity: 2 }];
const SMALL_CART = [{ product_id: new mongoose.Types.ObjectId(), unit_price: 80_000, quantity: 1 }];

test.before(() => mongoose.connect(config.mongoUri));
test.after(async () => {
  await OneTimeDiscount.deleteMany({ tenant_id: { $in: [SHOP_A, SHOP_B] } });
  await mongoose.disconnect();
});

const issue = (input = {}) => oneTime.generate(SHOP_A, STAFF, { minimum_spend: 1000, percent_off: 10, ...input });
const price = (code, customerEmail = "jo@example.com", items = CART, tenantId = SHOP_A) =>
  resolveCheckoutDiscount(tenantId, { code, items, shippingCents: 0, customerEmail });
/** A stand-in order: only the fields the hold and redeem steps read. */
const order = (doc, tenantId = SHOP_A) => ({ _id: new mongoose.Types.ObjectId(), tenant_id: tenantId, one_time_discount_id: doc._id });
const hold = (doc, o, email = "jo@example.com") =>
  checkout.reserveForOrder({ _id: doc._id }, { tenantId: o.tenant_id, orderId: o._id, customerEmail: email });

test("codes are unique, prefixed and record who made them", async () => {
  const [a, b] = await Promise.all([issue(), issue()]);
  assert.match(a.code, /^PM-[A-Z0-9]{6}$/);
  assert.notEqual(a.code, b.code);
  assert.equal(a.status, STATUS.AVAILABLE);
  assert.equal(a.minimum_spend, 1000);
  assert.equal(a.events[0].type, EVENT.GENERATED);
});

test("checkout applies the percent to the whole subtotal once the minimum is met", async () => {
  const { code } = await issue();
  const priced = await price(code.toLowerCase());
  assert.equal(priced.amount, 12_000);
  assert.equal(priced.discount.one_time, true);
});

test("checkout explains a missed minimum spend in the brief's words", async () => {
  const { code } = await issue();
  await assert.rejects(price(code, "jo@example.com", SMALL_CART), {
    message: "Your order does not meet the minimum spend requirement of $1,000 for this discount.",
  });
});

test("a dollar code takes that amount off, with no minimum by default", async () => {
  const doc = await oneTime.generate(SHOP_A, STAFF, { discount_type: "fixed", amount_off: 10 });
  assert.deepEqual([doc.amount_off, doc.percent_off, doc.minimum_spend], [10, null, 0]);
  assert.equal((await price(doc.code)).amount, 1000);
  const cart = (cents) => [{ ...SMALL_CART[0], unit_price: cents }];
  assert.equal((await price(doc.code, "jo@example.com", cart(1000))).amount, 1000);
  await assert.rejects(price(doc.code, "jo@example.com", cart(999)), { message: /minimum spend requirement of \$10 / });
});

test("another store's code is not found", async () => {
  const { code } = await issue();
  await assert.rejects(price(code, "jo@example.com", CART, SHOP_B), { message: /not valid/ });
});

test("concurrent checkouts: one order holds the code, the rest are refused", async () => {
  const doc = await issue();
  const emails = ["a@example.com", "b@example.com", "c@example.com", "d@example.com"];
  const results = await Promise.allSettled(emails.map((e) => hold(doc, order(doc), e)));
  assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
  assert.ok(results.filter((r) => r.status === "rejected").every((r) => r.reason.status === 409));
});

test("the same shopper may take over their own hold after going back", async () => {
  const doc = await issue();
  const first = order(doc);
  const second = order(doc);
  await hold(doc, first);
  await hold(doc, second);
  const stored = await OneTimeDiscount.findById(doc._id).lean();
  assert.equal(String(stored.reserved_order_id), String(second._id));
  await assert.rejects(price(doc.code, "someone@example.com"), { message: /another checkout/ });
});

test("payment redeems it once; reuse is refused with the brief's message", async () => {
  const doc = await issue();
  const paid = order(doc);
  await hold(doc, paid);
  await checkout.redeemForOrder(paid);
  await checkout.redeemForOrder(paid);

  const stored = await OneTimeDiscount.findById(doc._id).lean();
  assert.equal(stored.status, STATUS.REDEEMED);
  assert.equal(String(stored.redeemed_order_id), String(paid._id));
  assert.equal(stored.events.filter((e) => e.type === EVENT.REDEEMED).length, 1);
  await assert.rejects(price(doc.code), {
    message: "This discount code has already been used and is no longer valid.",
  });
});

test("a cancelled or abandoned order gives the code back", async () => {
  const doc = await issue();
  const abandoned = order(doc);
  await hold(doc, abandoned, "x@example.com");
  await releaseOrderDiscounts(abandoned, "Checkout abandoned");
  const stored = await OneTimeDiscount.findById(doc._id).lean();
  assert.equal(stored.status, STATUS.AVAILABLE);
  assert.equal(stored.reserved_order_id, null);
  assert.equal((await price(doc.code, "y@example.com")).amount, 12_000);
});

test("a disabled code is refused at checkout and cannot be disabled twice", async () => {
  const doc = await issue();
  const disabled = await oneTime.disable(SHOP_A, doc._id, STAFF);
  assert.equal(disabled.status, STATUS.DISABLED);
  await assert.rejects(price(doc.code), { message: "This discount code is no longer valid." });
  await assert.rejects(oneTime.disable(SHOP_A, doc._id, STAFF), (e) => e.status === 409);
});

test("emailing records the address and the send; other stores can't touch it", async (t) => {
  const sent = t.mock.method(emailService, "sendOneTimeDiscountCode", async () => true);
  const doc = await issue();
  const after = await oneTime.sendEmail(SHOP_A, doc._id, STAFF, { email: "Jo@Example.com" });
  assert.equal(sent.mock.callCount(), 1);
  assert.equal(sent.mock.calls[0].arguments[0].to, "jo@example.com");
  assert.equal(sent.mock.calls[0].arguments[0].minimumSpend, "$1,000");
  assert.equal(after.customer_email, "jo@example.com");
  assert.equal(after.events[0].type, EVENT.EMAILED);

  await assert.rejects(oneTime.getDetail(SHOP_B, doc._id), (e) => e.status === 404);
  await assert.rejects(oneTime.sendEmail(SHOP_B, doc._id, STAFF, { email: "x@example.com" }), (e) => e.status === 404);
  const listed = await oneTime.list(SHOP_B, { skip: 0, limit: 50 });
  assert.equal(listed.total, 0);
});

test("the list filters by status and searches code or email", async () => {
  const doc = await issue({ customer_email: "find-me@example.com" });
  const bySearch = await oneTime.list(SHOP_A, { search: "find-me", skip: 0, limit: 10 });
  assert.ok(bySearch.items.some((i) => i.code === doc.code));
  const redeemed = await oneTime.list(SHOP_A, { status: STATUS.REDEEMED, skip: 0, limit: 50 });
  assert.ok(redeemed.items.every((i) => i.status === STATUS.REDEEMED));
});
