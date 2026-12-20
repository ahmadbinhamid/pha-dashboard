// routes/featurePermissions.http.test.js
// Each widget and split-out feature answers only to its own permission. Mongo.

const test = require("node:test");
const { before, after } = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const mongoose = require("mongoose");
const config = require("../config");
const app = require("../app");
const { trackFixtureTenant } = require("../testUtils/fixtureTenants");
const { registerTenantWithAdmin } = require("../services/tenant.service");
const { signJwt } = require("../utils/auth/jwt");
const Membership = require("../models/Membership");
const Role = require("../models/Role");
const User = require("../models/User");

const run = crypto.randomUUID().slice(0, 8);
let server;
let base;
let tenant;
let owner;

before(async () => {
  await mongoose.connect(config.mongoUri);
  server = app.listen(0, "127.0.0.1");
  await new Promise((r) => server.once("listening", r));
  base = `http://127.0.0.1:${server.address().port}/api/v1`;
  ({ tenant, user: owner } = await registerTenantWithAdmin({
    company_name: `Widgets ${run}`,
    first_name: "Owner",
    last_name: "W",
    email: `widgets-${run}@example.com`,
    password: "Correct-Horse-42",
  }));
  trackFixtureTenant(tenant);
});

after(async () => {
  await new Promise((r) => server.close(r));
  await mongoose.disconnect();
});

/** A caller whose role holds exactly `permissions`. */
async function as(...permissions) {
  const id = crypto.randomUUID().slice(0, 8);
  const role = await Role.create({ tenant_id: tenant._id, name: `Role ${id}`, permissions });
  const user = await User.create({
    tenant_id: tenant._id,
    first_name: "Sam",
    last_name: "Staff",
    email: `widgets-${id}@example.com`,
    password: "Correct-Horse-42",
    status: owner.status,
  });
  await Membership.create({ tenant_id: tenant._id, user_id: user._id, role_id: role._id, is_default: true });
  const headers = { Authorization: `Bearer ${signJwt({ sub: String(user._id) })}`, "Content-Type": "application/json" };
  return async (path, options = {}) => {
    const res = await fetch(`${base}${path}`, { headers, ...options });
    return { status: res.status, data: (await res.json()).data };
  };
}

test("stats hold only the figures for the widgets a role has", async () => {
  const call = await as("dashboard.view", "dashboard.pending_orders");
  const stats = await call("/dashboard/stats");
  assert.equal(stats.status, 200);
  assert.deepEqual(Object.keys(stats.data).sort(), ["pendingOrdersAvgAgeHours", "pendingOrdersCount"]);
  for (const path of ["channels", "order-volume", "activity", "critical-stock"]) {
    assert.equal((await call(`/dashboard/${path}`)).status, 403, path);
  }
});

test("order volume alone carries no revenue; the revenue widget adds it", async () => {
  const counts = await (await as("dashboard.view", "dashboard.order_volume"))("/dashboard/order-volume");
  assert.deepEqual(Object.keys(counts.data), ["points"]);
  assert.deepEqual(Object.keys(counts.data.points[0]), ["date", "orders", "items"]);
  const money = await (await as("dashboard.view", "dashboard.revenue"))("/dashboard/order-volume");
  assert.equal(money.data.points[0].revenueCents, 0);
  assert.equal(money.data.previousPeriodRevenueCents, 0);
});

test("widgets need dashboard.view, while Reports keeps its own figures", async () => {
  assert.equal((await (await as("dashboard.revenue"))("/dashboard/order-volume")).status, 403);
  const reports = await as("reports.view");
  const stats = await reports("/dashboard/stats");
  assert.equal(stats.data.totalInventoryValue, 0);
  assert.equal(stats.data.pendingOrdersCount, undefined);
  assert.equal((await reports("/dashboard/order-volume")).data.points[0].revenueCents, 0);
  assert.equal((await reports("/dashboard/activity")).status, 403);
});

const FEATURES = [
  ["contacts.view", "/campaigns/contacts"],
  ["automations.view", "/campaigns/automations"],
  ["follow_ups.view", "/campaigns/follow-ups"],
  ["feedback.view", "/campaigns/feedback"],
  ["businesses.view", "/business"],
  ["one_time_discounts.view", "/discounts/one-time"],
  ["messages.share_stock", "/chat/stock?search=x"],
];

test("each feature opens with its own permission, not its old one", async () => {
  const old = await as("campaigns.view", "customers.view", "discounts.view", "messages.view", "messages.reply");
  for (const [permission, path] of FEATURES) {
    assert.equal((await old(path)).status, 403, `${path} without ${permission}`);
    assert.equal((await (await as(permission))(path)).status, 200, `${path} with ${permission}`);
  }
});

test("shared pickers stay open to the screens that use them", async () => {
  const campaigns = await as("campaigns.view");
  assert.equal((await campaigns("/campaigns/contacts/lists")).status, 200);
  assert.equal((await campaigns("/business/options")).status, 200);
  assert.equal((await (await as("automations.view"))("/campaigns/templates")).status, 200);
});

test("a reply can't attach stock without messages.share_stock", async () => {
  const id = new mongoose.Types.ObjectId();
  const body = JSON.stringify({ body: "Hi", product_ids: [String(id)] });
  const reply = await as("messages.view", "messages.reply");
  assert.equal((await reply(`/chat/conversations/${id}/messages`, { method: "POST", body })).status, 403);
});

test("channel status opens with integrations.view, its logs don't", async () => {
  const call = await as("integrations.view");
  const channels = await call("/channels");
  assert.equal(channels.status, 200);
  assert.ok(channels.data.some((c) => c.key === "ebay"));
  assert.equal((await call("/channels/ebay/logs")).status, 403);
  assert.notEqual((await call("/ebay/business-policies")).status, 403);
  assert.equal((await (await as("products.view"))("/channels")).status, 403);
});
