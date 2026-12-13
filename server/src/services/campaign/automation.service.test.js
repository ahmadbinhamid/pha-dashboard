// services/campaign/automation.service.test.js
// Who each automation emails, once only, and stale cart skips. Needs Mongo.

const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const mongoose = require("mongoose");
const config = require("../../config");
const { fixtureId } = require("../../testUtils/fixtureTenants");

// Stub the queue before the service binds it, so nothing is really emailed.
const queued = [];
require("../../queues/campaign.queue").enqueueAutomationSends = async (ids) => queued.push(...ids.map(String));

const Order = require("../../models/Order");
const Product = require("../../models/Product");
const Contact = require("../../models/Contact");
const AutomationSend = require("../../models/AutomationSend");
const CampaignAutomation = require("../../models/CampaignAutomation");
const AbandonedCheckout = require("../../models/AbandonedCheckout");
const { sweepAutomation, processAutomationSendJob, withCart } = require("./automation.service");
const { captureCheckout, cartProductItems } = require("./checkout-recovery.service");

const TENANT = fixtureId();
const HOUR = 3_600_000;
const NOW = new Date();
const ago = (hours) => new Date(NOW - hours * HOUR);

async function automation(kind, overrides = {}) {
  return (
    await CampaignAutomation.create({
      tenant_id: TENANT,
      kind,
      delay: kind === "win_back" ? 90 : 3,
      subject: "Hi {{first_name}}",
      body_html: "<p>Hello</p>",
      design: { blocks: [] },
      enabled: true,
      enabled_at: ago(24 * 30),
      ...overrides,
    })
  ).toObject();
}

async function product() {
  const id = crypto.randomUUID();
  return Product.create({ tenant_id: TENANT, title: `Pads ${id}`, slug: `pads-${id}`, price: 89.95, status: "active", is_published_online: true });
}

async function order(email, daysAgo, status = "paid") {
  const suffix = crypto.randomUUID();
  const doc = await Order.create({
    tenant_id: TENANT,
    order_number: `TEST-AU-${suffix}`,
    invoice_number: `TEST-AU-INV-${suffix}`,
    items: [{ product: fixtureId(), name: "Brake pads", unit_price: 5000, quantity: 1 }],
    customer: { name: "Test Buyer", email, phone: null },
    delivery_method: "pickup",
    subtotal: 5000,
    shipping_cost: 0,
    tax_amount: 455,
    total: 5000,
    currency: "aud",
    channel: "storefront",
    status,
    payment_status: "paid",
    guest_access_token: crypto.randomBytes(16).toString("hex"),
  });
  // Raw write: Mongoose treats created_at as immutable.
  await Order.collection.updateOne({ _id: doc._id }, { $set: { created_at: ago(daysAgo * 24) } });
  return doc;
}

const subscribe = (email, extra = {}) =>
  Contact.create({ tenant_id: TENANT, email, source: "newsletter", status: "subscribed", ...extra });

test.before(() => mongoose.connect(config.mongoUri));
test.after(() => mongoose.disconnect());

test("checkout capture needs consent, keeps only this store's products", async () => {
  const p = await product();
  const email = `cart-${crypto.randomUUID()}@example.com`;
  const items = [{ product: String(p._id), quantity: 2 }, { product: String(fixtureId()), quantity: 1 }];
  assert.deepEqual(await captureCheckout(TENANT, { email, items, marketing_opt_in: false }), { saved: false });
  assert.deepEqual(await captureCheckout(TENANT, { email, items, marketing_opt_in: true }), { saved: true });
  const saved = await AbandonedCheckout.findOne({ tenant_id: TENANT, email }).lean();
  assert.equal(saved.items.length, 1);
  const [line] = await cartProductItems(saved);
  assert.equal(line.title, `${p.title} × 2`);
  assert.equal(line.price_label, "$89.95");
  assert.equal((await Contact.findOne({ tenant_id: TENANT, email }).lean()).status, "subscribed");
  await captureCheckout(TENANT, { email, items, marketing_opt_in: false });
  assert.equal(await AbandonedCheckout.countDocuments({ tenant_id: TENANT, email }), 0);
});

test("cart reminders go once per abandoned cart, after the wait", async () => {
  const a = await automation("abandoned_cart");
  const p = await product();
  const due = `due-${crypto.randomUUID()}@example.com`;
  const fresh = `fresh-${crypto.randomUUID()}@example.com`;
  for (const email of [due, fresh]) {
    await captureCheckout(TENANT, { email, items: [{ product: String(p._id), quantity: 1 }], marketing_opt_in: true });
  }
  await AbandonedCheckout.updateOne({ tenant_id: TENANT, email: due }, { $set: { activity_at: ago(4) } });
  queued.length = 0;
  assert.equal(await sweepAutomation(a, NOW), 1);
  assert.equal(await sweepAutomation(a, NOW), 0);
  const send = await AutomationSend.findOne({ automation_id: a._id }).lean();
  assert.ok(send.key.startsWith("cart:"));

  // Paid since leaving the cart: the reminder is skipped, not sent.
  await order(due, 0);
  const job = { data: { sendId: String(send._id) }, attemptsMade: 0, opts: { attempts: 1 } };
  assert.equal(await processAutomationSendJob(job), "skipped");
});

test("welcome goes to new newsletter signups after switch-on only", async () => {
  const a = await automation("welcome", { delay: 0, enabled_at: ago(2) });
  const fresh = await subscribe(`new-${crypto.randomUUID()}@example.com`, { subscribed_at: ago(1) });
  await subscribe(`old-${crypto.randomUUID()}@example.com`, { subscribed_at: ago(5) });
  await subscribe(`import-${crypto.randomUUID()}@example.com`, { source: "import", subscribed_at: ago(1) });
  assert.equal(await sweepAutomation(a, NOW), 1);
  const send = await AutomationSend.findOne({ automation_id: a._id }).lean();
  assert.equal(String(send.contact_id), String(fresh._id));
});

test("win-back reaches lapsed subscribed buyers, not recent or unsubscribed", async () => {
  const a = await automation("win_back");
  const lapsed = `lapsed-${crypto.randomUUID()}@example.com`;
  const active = `active-${crypto.randomUUID()}@example.com`;
  const noConsent = `nocon-${crypto.randomUUID()}@example.com`;
  await subscribe(lapsed);
  await subscribe(active);
  await order(lapsed, 95);
  await order(active, 95);
  await order(active, 10);
  await order(noConsent, 95);
  assert.equal(await sweepAutomation(a, NOW), 1);
  const send = await AutomationSend.findOne({ automation_id: a._id }).populate("contact_id").lean();
  assert.equal(send.contact_id.email, lapsed);
});

test("cart emails swap products blocks and /cart links, in columns too", () => {
  const design = {
    blocks: [
      { id: "p", type: "products", props: { items: [] } },
      { id: "b", type: "button", props: { url: "/cart" } },
      { id: "c", type: "columns", props: { columns: [{ blocks: [{ id: "b2", type: "button", props: { url: "/shop" } }] }] } },
    ],
  };
  const out = withCart(design, [{ title: "Pads" }], "https://x.test/cart/restore/t");
  assert.equal(out.blocks[0].props.items[0].title, "Pads");
  assert.equal(out.blocks[1].props.url, "https://x.test/cart/restore/t");
  assert.equal(out.blocks[2].props.columns[0].blocks[0].props.url, "/shop");
});
