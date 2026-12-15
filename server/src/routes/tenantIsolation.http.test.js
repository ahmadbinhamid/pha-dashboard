// routes/tenantIsolation.http.test.js
// What guests, outsiders and limited staff can reach, via the app. Mongo.

const test = require("node:test");
const { before, after, mock } = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const mongoose = require("mongoose");
const config = require("../config");
// Stubbed before the app loads: a product save would open live queues.
mock.method(require("../queues/search.queue"), "enqueueSearchJob", async () => ({ id: "fake-search" }));
mock.method(require("../queues/channel.queue"), "enqueueChannelJob", async () => ({ id: "fake-channel" }));
const app = require("../app");
const { trackFixtureTenant } = require("../testUtils/fixtureTenants");
const { registerTenantWithAdmin } = require("../services/tenant.service");
const { signJwt } = require("../utils/auth/jwt");
const { identifySocket } = require("../services/socket-auth.service");
const userService = require("../services/user.service");
const Attachment = require("../models/Attachment");
const Location = require("../models/Location");
const Membership = require("../models/Membership");
const Order = require("../models/Order");
const Product = require("../models/Product");
const Role = require("../models/Role");
const User = require("../models/User");

const run = crypto.randomUUID().slice(0, 8);
let server;
let base;
let storeA;
let storeB;

const tokenFor = (user) => signJwt({ sub: String(user._id) });

async function makeStore(name) {
  const { tenant, user } = await registerTenantWithAdmin({
    company_name: `Isolation ${name} ${run}`,
    first_name: "Owner",
    last_name: name,
    email: `iso-${name}-${run}@example.com`.toLowerCase(),
    password: "Correct-Horse-42",
  });
  trackFixtureTenant(tenant);
  return { tenant, user, token: tokenFor(user) };
}

before(async () => {
  await mongoose.connect(config.mongoUri);
  server = app.listen(0, "127.0.0.1");
  await new Promise((r) => server.once("listening", r));
  base = `http://127.0.0.1:${server.address().port}/api/v1`;
  storeA = await makeStore("A");
  storeB = await makeStore("B");
});

after(async () => {
  await new Promise((r) => server.close(r));
  await mongoose.disconnect();
});

async function call(path, { method = "GET", token, slug, tenantId, body } = {}) {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token && { Authorization: `Bearer ${token}` }),
      ...(slug && { "X-Tenant-Slug": slug }),
      ...(tenantId && { "X-Tenant-Id": String(tenantId) }),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, body: await res.json() };
}

/** A member of store A whose role holds exactly `permissions`. */
async function makeStaff(permissions) {
  const id = crypto.randomUUID().slice(0, 8);
  const role = await Role.create({ tenant_id: storeA.tenant._id, name: `Role ${id}`, permissions });
  const user = await User.create({
    tenant_id: storeA.tenant._id,
    first_name: "Sam",
    last_name: "Staff",
    email: `staff-${id}@example.com`,
    password: "Correct-Horse-42",
    status: storeA.user.status,
  });
  await Membership.create({ tenant_id: storeA.tenant._id, user_id: user._id, role_id: role._id, is_default: true });
  return { user, token: tokenFor(user) };
}

function makeProduct(tenant, extra) {
  const id = crypto.randomUUID();
  return Product.create({ tenant_id: tenant._id, title: `Pads ${id}`, slug: `pads-${id}`, cost_price: 12, ...extra });
}

test("store B can't open store A, by header or by id", async () => {
  const product = await makeProduct(storeA.tenant);
  const shelf = await Location.create({ tenant_id: storeA.tenant._id, name: `Shelf ${run}` });
  const asA = await call("/order", { token: storeB.token, tenantId: storeA.tenant._id });
  assert.equal(asA.status, 403);
  assert.equal((await call(`/location/${shelf._id}`, { token: storeB.token })).status, 404);
  assert.equal((await call(`/location/${shelf._id}`, { method: "DELETE", token: storeB.token })).status, 404);
  assert.equal((await call(`/product/${product.slug}`, { token: storeB.token })).status, 404);
  assert.ok(await Location.exists({ _id: shelf._id }));
});

test("a signed-in outsider sees a store as any shopper does", async () => {
  const live = await makeProduct(storeA.tenant, { status: "active", is_published_online: true });
  const draft = await makeProduct(storeA.tenant);
  const outsider = await makeStaff([]);
  await Membership.deleteOne({ user_id: outsider.user._id });
  const opts = { token: outsider.token, slug: storeA.tenant.slug };

  const seen = await call(`/product/${live.slug}`, opts);
  assert.equal(seen.status, 200);
  assert.equal(seen.body.data.cost_price, undefined);
  assert.equal((await call(`/product/${draft.slug}`, opts)).status, 404);
});

test("view-only staff can't delete a store's files", async () => {
  const uid = crypto.randomUUID();
  const file = await Attachment.create({
    tenant_id: storeA.tenant._id,
    uid,
    file_name: `${uid}.jpg`,
    original_name: "a.jpg",
    mime_type: "image/jpeg",
    size: 1,
    type: "image",
  });
  const viewer = await makeStaff(["products.view"]);
  assert.equal((await call(`/attachment/${file._id}`, { method: "DELETE", token: viewer.token })).status, 403);
  assert.equal((await call(`/attachment/${file._id}`, { method: "DELETE", token: storeB.token })).status, 404);
  assert.ok(await Attachment.exists({ _id: file._id }));
});

test("a customer's order page never carries staff notes", async () => {
  const id = crypto.randomUUID();
  const order = await Order.create({
    tenant_id: storeA.tenant._id,
    order_number: `TEST-${id}`,
    invoice_number: `TEST-INV-${id}`,
    items: [{ product: new mongoose.Types.ObjectId(), name: "Pads", unit_price: 5000, quantity: 1 }],
    customer: { name: "Jo", email: "jo@example.com", phone: null },
    delivery_method: "pickup",
    subtotal: 5000,
    tax_amount: 455,
    total: 5000,
    currency: "aud",
    channel: "storefront",
    guest_access_token: "g".repeat(32),
    internal_notes: [{ text: "Haggles every time" }],
  });
  const path = (token) => `/order/${order._id}?token=${token}`;
  const mine = await call(path("g".repeat(32)), { slug: storeA.tenant.slug });
  assert.equal(mine.status, 200);
  assert.doesNotMatch(JSON.stringify(mine.body), /Haggles|guest_access_token/);
  assert.notEqual((await call(path("wrong"), { slug: storeA.tenant.slug })).status, 200);
});

test("malformed ids are a 400, not a server error", async () => {
  for (const path of ["/location/x", "/listings/x", "/ebay/listings/x"]) {
    assert.equal((await call(path, { token: storeA.token })).status, 400, path);
  }
});

test("a socket is staff only while the session itself is valid", async () => {
  const staff = await makeStaff(["messages.view"]);
  assert.equal((await identifySocket(staff.token)).sub, String(staff.user._id));
  assert.equal(await identifySocket(signJwt({ sub: String(staff.user._id), purpose: "login" })), null);
  await userService.setUserLock(staff.user._id, { locked: true });
  assert.equal(await identifySocket(staff.token), null);
  assert.equal(await identifySocket("garbage"), null);
});

test("a product saves in its own store; another store can't touch it", async () => {
  const product = await makeProduct(storeA.tenant);
  const foreign = await Attachment.create({
    tenant_id: storeB.tenant._id, uid: crypto.randomUUID(), original_name: "b.png", file_name: `b-${run}.png`, mime_type: "image/png", type: "image", size: 1,
  });
  const save = (token, body) => call(`/product/${product._id}`, { method: "PUT", token, body });

  assert.equal((await save(storeA.token, { title: "Renamed" })).status, 200);
  assert.equal((await save(storeB.token, { title: "Hijacked" })).status, 404);
  await save(storeA.token, { attachments: [String(foreign._id)] });

  const saved = await Product.findById(product._id).lean();
  assert.equal(saved.title, "Renamed");
  assert.ok(!(saved.attachments ?? []).some((id) => String(id) === String(foreign._id)), "store B's photo isn't linked");
});
