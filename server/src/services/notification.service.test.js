// services/notification.service.test.js
// Recipients and opt-outs, push, tabs, list/mark-read, prefs. Needs Mongo.

const test = require("node:test");
const { before, after, mock } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const { fixtureId } = require("../testUtils/fixtureTenants");
const crypto = require("node:crypto");
const config = require("../config");

const Notification = require("../models/Notification");
const User = require("../models/User");
const Role = require("../models/Role");
const Membership = require("../models/Membership");
const pushService = require("./push.service");
const realtimeService = require("./realtime.service");
const { SYSTEM_ROLE } = require("../constants/access.constants");
const notificationService = require("./notification.service");

// One connection per file: t.after() runs in registration order, not LIFO.
before(() => mongoose.connect(config.mongoUri));
after(() => mongoose.disconnect());

/** Joins a user to a tenant: Admin role, or one with `permissions`. */
async function joinTenant(tenantId, user, { admin = false, permissions = [] } = {}) {
  const role = await Role.create({
    tenant_id: tenantId,
    name: admin ? SYSTEM_ROLE.ADMIN : `Role ${crypto.randomUUID()}`,
    permissions,
  }).catch(() => Role.findOne({ tenant_id: tenantId, name: SYSTEM_ROLE.ADMIN }));
  await Membership.create({ tenant_id: tenantId, user_id: user._id, role_id: role._id });
}

async function makeUser(tenantId, { role = "user", status = "active", permissions = [] } = {}) {
  const suffix = crypto.randomUUID();
  const user = await User.create({
    tenant_id: tenantId,
    first_name: "Test",
    last_name: "User",
    email: `notif-test-${suffix}@example.com`,
    password: "password123",
    role,
    status,
  });
  await joinTenant(tenantId, user, { admin: role === "admin", permissions });
  return user;
}

function makeFakeOrder(tenantId, overrides = {}) {
  return {
    _id: fixtureId(),
    tenant_id: tenantId,
    order_number: `TEST-${crypto.randomUUID()}`,
    channel: "manual",
    total: 5000,
    customer: { name: "Jane Doe" },
    ...overrides,
  };
}

function cleanupUsers(t, users) {
  t.after(() => User.deleteMany({ _id: { $in: users.map((u) => u._id) } }));
}

function cleanupNotifications(t, tenantId) {
  t.after(() => Notification.deleteMany({ tenant_id: tenantId }));
}

test("notifyNewOrder: alerts Admins and orders.view roles, skips others and inactive accounts", async (t) => {
  const tenantId = fixtureId();
  const admin = await makeUser(tenantId, { role: "admin", status: "active" });
  const sales = await makeUser(tenantId, { permissions: ["orders.view"] });
  const plainUser = await makeUser(tenantId, { role: "user", status: "active" });
  const inactiveAdmin = await makeUser(tenantId, { role: "admin", status: "inactive" });
  cleanupUsers(t, [admin, sales, plainUser, inactiveAdmin]);
  cleanupNotifications(t, tenantId);

  const emitSpy = mock.method(realtimeService, "emitNotification", () => {});
  t.after(() => emitSpy.mock.restore());

  const order = makeFakeOrder(tenantId);
  await notificationService.notifyNewOrder(tenantId, order);

  const notifications = await Notification.find({ tenant_id: tenantId });
  const recipientIds = notifications.map((n) => n.user_id.toString());

  assert.equal(notifications.length, 2, "only people who can view orders are alerted");
  assert.ok(recipientIds.includes(admin._id.toString()));
  assert.ok(recipientIds.includes(sales._id.toString()));
  assert.ok(!recipientIds.includes(plainUser._id.toString()), "a role without orders.view must not be notified");
  assert.ok(!recipientIds.includes(inactiveAdmin._id.toString()), "an inactive admin must not be notified");

  const one = notifications[0];
  assert.equal(one.type, "order.new");
  assert.equal(one.data.order_number, order.order_number);
  assert.equal(one.data.customer_name, "Jane Doe");
  assert.equal(one.read_at, null);
});

test("notifyNewOrder: emits a live event to exactly the notified recipients, in their tenant", async (t) => {
  const tenantId = fixtureId();
  const admin = await makeUser(tenantId, { role: "admin", status: "active" });
  cleanupUsers(t, [admin]);
  cleanupNotifications(t, tenantId);

  const emitSpy = mock.method(realtimeService, "emitNotification", () => {});
  t.after(() => emitSpy.mock.restore());

  const order = makeFakeOrder(tenantId);
  await notificationService.notifyNewOrder(tenantId, order);

  assert.equal(emitSpy.mock.calls.length, 1);
  const [emittedTenant, userIds, payload] = emitSpy.mock.calls[0].arguments;
  assert.deepEqual(userIds, [admin._id.toString()]);
  assert.equal(String(emittedTenant), String(tenantId));
  assert.equal(payload.type, "order.new");
  assert.equal(payload.data.order_number, order.order_number);
});

test("notifyNewOrder: a tenant with nobody who can view orders is a no-op — no Notification, no emit, no throw", async (t) => {
  const tenantId = fixtureId();
  const plainUser = await makeUser(tenantId, { role: "user", status: "active" });
  cleanupUsers(t, [plainUser]);
  cleanupNotifications(t, tenantId);

  const emitSpy = mock.method(realtimeService, "emitNotification", () => {
    throw new Error("must not be called — zero eligible recipients");
  });
  t.after(() => emitSpy.mock.restore());

  const order = makeFakeOrder(tenantId);
  await assert.doesNotReject(() => notificationService.notifyNewOrder(tenantId, order));

  const count = await Notification.countDocuments({ tenant_id: tenantId });
  assert.equal(count, 0);
  assert.equal(emitSpy.mock.calls.length, 0);
});

test("listNotifications: pagination and unread_count are correct against a mix of read/unread fixtures", async (t) => {
  const tenantId = fixtureId();
  const otherTenantId = fixtureId();
  const user = await makeUser(tenantId, { role: "admin" });
  cleanupUsers(t, [user]);
  cleanupNotifications(t, tenantId);
  t.after(() => Notification.deleteMany({ tenant_id: otherTenantId }));

  const docs = await Notification.insertMany([
    { tenant_id: tenantId, user_id: user._id, type: "order.new", title: "A", message: "a", read_at: null },
    { tenant_id: tenantId, user_id: user._id, type: "order.new", title: "B", message: "b", read_at: null },
    { tenant_id: tenantId, user_id: user._id, type: "order.new", title: "C", message: "c", read_at: new Date() },
    // Same user id across tenants can't happen; a different user proves scoping.
    { tenant_id: otherTenantId, user_id: fixtureId(), type: "order.new", title: "D", message: "d", read_at: null },
  ]);
  t.after(() => Notification.deleteMany({ _id: { $in: docs.map((d) => d._id) } }));

  const page1 = await notificationService.listNotifications(user._id, tenantId, { page: 1, limit: 2, skip: 0 });
  assert.equal(page1.total, 3);
  assert.equal(page1.unread_count, 2, "2 of the 3 fixtures for this tenant/user are unread");
  assert.equal(page1.items.length, 2);
  assert.equal(page1.totalPages, 2);

  const page2 = await notificationService.listNotifications(user._id, tenantId, { page: 2, limit: 2, skip: 2 });
  assert.equal(page2.items.length, 1);
});

test("markAsRead: only the requesting user's own notification can be marked read", async (t) => {
  const tenantId = fixtureId();
  const owner = await makeUser(tenantId, { role: "admin" });
  const otherUser = await makeUser(tenantId, { role: "admin" });
  cleanupUsers(t, [owner, otherUser]);
  cleanupNotifications(t, tenantId);

  const notif = await Notification.create({
    tenant_id: tenantId,
    user_id: owner._id,
    type: "order.new",
    title: "A",
    message: "a",
    read_at: null,
  });

  await notificationService.markAsRead(notif._id, otherUser._id);
  const stillUnread = await Notification.findById(notif._id);
  assert.equal(stillUnread.read_at, null, "another user must not be able to mark this notification read");

  await notificationService.markAsRead(notif._id, owner._id);
  const nowRead = await Notification.findById(notif._id);
  assert.ok(nowRead.read_at, "the owning user must be able to mark their own notification read");
});

test("markAllAsRead: only marks the requesting user's notifications within their own tenant", async (t) => {
  const tenantId = fixtureId();
  const otherTenantId = fixtureId();
  const user = await makeUser(tenantId, { role: "admin" });
  cleanupUsers(t, [user]);
  cleanupNotifications(t, tenantId);

  const [mine1, mine2, otherTenantSameUserIdShape] = await Notification.insertMany([
    { tenant_id: tenantId, user_id: user._id, type: "order.new", title: "A", message: "a", read_at: null },
    { tenant_id: tenantId, user_id: user._id, type: "order.new", title: "B", message: "b", read_at: null },
    { tenant_id: otherTenantId, user_id: user._id, type: "order.new", title: "C", message: "c", read_at: null },
  ]);
  t.after(() =>
    Notification.deleteMany({ _id: { $in: [mine1._id, mine2._id, otherTenantSameUserIdShape._id] } }),
  );

  await notificationService.markAllAsRead(user._id, tenantId);

  const [a, b, c] = await Promise.all([
    Notification.findById(mine1._id),
    Notification.findById(mine2._id),
    Notification.findById(otherTenantSameUserIdShape._id),
  ]);
  assert.ok(a.read_at);
  assert.ok(b.read_at);
  assert.equal(c.read_at, null, "a notification under a different tenant must not be touched");
});

test("notifyNewOrder: an admin who turned that channel off gets nothing", async (t) => {
  const emitSpy = mock.method(realtimeService, "emitNotification", () => {});
  t.after(() => emitSpy.mock.restore());
  const tenantId = fixtureId();
  const optedIn = await makeUser(tenantId, { role: "admin" });
  const optedOut = await makeUser(tenantId, { role: "admin" });
  cleanupUsers(t, [optedIn, optedOut]);
  cleanupNotifications(t, tenantId);
  await notificationService.updateNotificationPreferences(optedOut._id, { events: { ebay_orders: false } });

  await notificationService.notifyNewOrder(tenantId, makeFakeOrder(tenantId, { channel: "ebay" }));
  const rows = await Notification.find({ tenant_id: tenantId }).lean();
  assert.deepEqual(rows.map((r) => String(r.user_id)), [String(optedIn._id)]);

  // Other channels still reach the opted-out admin.
  await notificationService.notifyNewOrder(tenantId, makeFakeOrder(tenantId, { channel: "manual" }));
  assert.equal(await Notification.countDocuments({ tenant_id: tenantId, user_id: optedOut._id }), 1);
});

test("listNotifications: a tab filters its types and unread counts split per tab", async (t) => {
  const tenantId = fixtureId();
  const user = await makeUser(tenantId, { role: "admin" });
  cleanupUsers(t, [user]);
  cleanupNotifications(t, tenantId);
  await Notification.insertMany([
    { tenant_id: tenantId, user_id: user._id, type: "order.new", title: "A", message: "a" },
    { tenant_id: tenantId, user_id: user._id, type: "order.overdue", title: "B", message: "b" },
    { tenant_id: tenantId, user_id: user._id, type: "order.overdue", title: "C", message: "c" },
  ]);

  const invoices = await notificationService.listNotifications(String(user._id), String(tenantId), {
    page: 1, limit: 10, skip: 0, category: "invoices",
  });
  assert.equal(invoices.total, 2);
  assert.equal(invoices.unread_count, 3);
  assert.deepEqual(invoices.unread_by_category, { orders: 1, invoices: 2, messages: 0 });

  await notificationService.markAllAsRead(user._id, tenantId, { category: "invoices" });
  const after = await notificationService.listNotifications(user._id, tenantId, { page: 1, limit: 10, skip: 0 });
  assert.deepEqual(after.unread_by_category, { orders: 1, invoices: 0, messages: 0 });
});

test("preferences: everything defaults on and updates are partial", async (t) => {
  const tenantId = fixtureId();
  const user = await makeUser(tenantId, { role: "admin" });
  cleanupUsers(t, [user]);
  // Simulates a user saved before preferences existed.
  await User.updateOne({ _id: user._id }, { $unset: { notification_preferences: 1 } });

  const defaults = await notificationService.getNotificationPreferences(user._id);
  assert.equal(defaults.show_toasts, true);
  assert.equal(defaults.events.overdue_invoices, true);

  const updated = await notificationService.updateNotificationPreferences(user._id, {
    events: { storefront_orders: false },
    show_toasts: false,
  });
  assert.equal(updated.events.storefront_orders, false);
  assert.equal(updated.events.ebay_orders, true);
  assert.equal(updated.show_toasts, false);
});

// ── tenant isolation, payments, chats and push ──

const viewer = (tenantId) => makeUser(tenantId, { permissions: ["orders.view"] });

test("a member of two stores is only alerted inside the store it happened in", async (t) => {
  const emit = t.mock.method(realtimeService, "emitNotification", () => {});
  const [storeA, storeB] = [fixtureId(), fixtureId()];
  const both = await viewer(storeA);
  await joinTenant(storeB, both, { permissions: ["orders.view"] });
  const onlyB = await viewer(storeB);
  cleanupUsers(t, [both, onlyB]);

  await notificationService.notifyOrderPaid(storeA, makeFakeOrder(storeA), { amountPaid: 5000, amountDue: 0 });

  assert.deepEqual(emit.mock.calls.map((c) => [String(c.arguments[0]), c.arguments[1]]), [[String(storeA), [String(both._id)]]]);
  assert.equal(await Notification.countDocuments({ tenant_id: storeB }), 0);
  const inB = await notificationService.listNotifications(both._id, storeB, { page: 1, limit: 10, skip: 0 });
  assert.equal(inB.unread_count, 0);
});

test("a suspended member and a locked account get nothing", async (t) => {
  const tenantId = fixtureId();
  const [suspended, locked] = [await viewer(tenantId), await viewer(tenantId)];
  cleanupUsers(t, [suspended, locked]);
  await Membership.updateOne({ tenant_id: tenantId, user_id: suspended._id }, { status: "suspended" });
  await User.updateOne({ _id: locked._id }, { locked_at: new Date() });

  await notificationService.notifyNewOrder(tenantId, makeFakeOrder(tenantId));
  assert.equal(await Notification.countDocuments({ tenant_id: tenantId }), 0);
});

test("notifyOrderPaid: full and part payments read differently and push once", async (t) => {
  const push = t.mock.method(pushService, "queueAlerts", async () => {});
  const tenantId = fixtureId();
  const user = await viewer(tenantId);
  cleanupUsers(t, [user]);
  const order = makeFakeOrder(tenantId, { order_number: "1042", order_number_prefix: "ORD" });

  await notificationService.notifyOrderPaid(tenantId, order, { amountPaid: 5000, amountDue: 0 });
  await notificationService.notifyOrderPaid(tenantId, order, { amountPaid: 2000, amountDue: 3000 });

  const [full, part] = await Notification.find({ tenant_id: tenantId }).sort({ _id: 1 }).lean();
  assert.equal(full.title, "Order paid");
  assert.equal(full.message, "A$50.00 received from Jane Doe for order ORD-1042.");
  assert.equal(part.title, "Part payment received");
  assert.match(part.message, /A\$30\.00 still owing/);

  const [userIds, [alert]] = push.mock.calls[0].arguments;
  assert.deepEqual(userIds, [String(user._id)]);
  assert.equal(alert.url, `/orders/${order._id}`);
});

test("notifyPaymentReview: only people who can view payments", async (t) => {
  const tenantId = fixtureId();
  const payments = await makeUser(tenantId, { permissions: ["payments.view"] });
  const orders = await viewer(tenantId);
  cleanupUsers(t, [payments, orders]);
  await notificationService.notifyPaymentReview(tenantId, makeFakeOrder(tenantId), { _id: fixtureId() });
  const rows = await Notification.find({ tenant_id: tenantId }).lean();
  assert.deepEqual(rows.map((r) => String(r.user_id)), [String(payments._id)]);
});

test("notifyInvoicesOverdue: a batch saves every invoice but pushes one summary", async (t) => {
  const push = t.mock.method(pushService, "queueAlerts", async () => {});
  const tenantId = fixtureId();
  cleanupUsers(t, [await viewer(tenantId)]);
  await notificationService.notifyInvoicesOverdue(tenantId, [1, 2, 3].map(() => makeFakeOrder(tenantId)));
  assert.equal(await Notification.countDocuments({ tenant_id: tenantId }), 3);
  assert.equal(push.mock.calls[0].arguments[1].length, 1);
  assert.match(push.mock.calls[0].arguments[1][0].body, /^3 business invoices/);
});

test("notifyChat: one unread entry per chat, cleared for the reader only", async (t) => {
  const tenantId = fixtureId();
  const [a, b] = [await makeUser(tenantId), await makeUser(tenantId)];
  cleanupUsers(t, [a, b]);
  const conversationId = fixtureId();
  for (const message of ["Hi", "Is this in stock?"]) {
    await notificationService.notifyChat(tenantId, [a._id, b._id], { title: "Message from Jo", message, conversationId });
  }
  const rows = await Notification.find({ tenant_id: tenantId }).lean();
  assert.deepEqual(rows.map((r) => r.message), ["Is this in stock?", "Is this in stock?"]);

  await notificationService.markChatRead(tenantId, a._id, conversationId);
  const unread = await Notification.find({ tenant_id: tenantId, read_at: null }).lean();
  assert.deepEqual(unread.map((r) => String(r.user_id)), [String(b._id)]);
});
