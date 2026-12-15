// services/notification.service.js
// Owns Notification access: who is alerted, then bell, socket and push.

const mongoose = require("mongoose");
const Notification = require("../models/Notification");
const User = require("../models/User");
const membershipService = require("./membership.service");
const pushService = require("./push.service");
const realtimeService = require("./realtime.service");
const { findTenantsByIds } = require("./tenant.service");
const { toPushAlert } = require("../utils/notificationAlert");
const { formatOrderNumber } = require("../utils/orderNumberFormat");
const { formatCentsAsDollars } = require("../utils/currency");
const { USER_STATUS } = require("../constants/user.constants");
const {
  NOTIFICATION_TYPE,
  NOTIFICATION_CATEGORY_TYPES,
  NOTIFICATION_EVENT,
  NOTIFICATION_EVENT_PERMISSION,
  NEW_ORDER_EVENT_BY_CHANNEL,
} = require("../constants/notification.constants");

/** Of these people, the ids with a live account who kept `event` on. */
async function optedIn(userIds, event) {
  if (!userIds.length) return [];
  // $ne false, not true: users saved before preferences existed stay opted in.
  const users = await User.find({
    _id: { $in: userIds },
    status: USER_STATUS.ACTIVE,
    locked_at: null,
    [`notification_preferences.events.${event}`]: { $ne: false },
  })
    .select("_id")
    .lean();
  return users.map((u) => String(u._id));
}

/** Active members of this tenant who may see `event` and want it. */
async function recipientsFor(tenantId, event) {
  const members = await membershipService.listUsersWithPermission(tenantId, NOTIFICATION_EVENT_PERMISSION[event]);
  return optedIn(members.map((m) => m._id), event);
}

const orderData = (order) => ({
  order_id: order._id,
  order_number: order.order_number,
  channel: order.channel,
  total: order.total,
  customer_name: order.customer?.company_name || order.customer?.name || null,
});

/** One insert for every recipient x notification, then socket and push. */
async function deliver(tenantId, userIds, notifications, { summary = null } = {}) {
  if (!userIds.length || !notifications.length) return;

  await Notification.insertMany(
    userIds.flatMap((userId) => notifications.map((n) => ({ tenant_id: tenantId, user_id: userId, ...n }))),
  );
  notifications.forEach((n) => realtimeService.emitNotification(tenantId, userIds, n));

  const [store] = await findTenantsByIds([tenantId]);
  const alerts = summary ? [summary] : notifications.map((n) => toPushAlert(n, store?.name));
  await pushService.queueAlerts(userIds, alerts);
}

async function notifyMembers(tenantId, event, notifications, options) {
  await deliver(tenantId, await recipientsFor(tenantId, event), notifications, options);
}

async function notifyNewOrder(tenantId, order) {
  const data = orderData(order);
  const event = NEW_ORDER_EVENT_BY_CHANNEL[order.channel] ?? NOTIFICATION_EVENT.STOREFRONT_ORDERS;
  await notifyMembers(tenantId, event, [
    {
      type: NOTIFICATION_TYPE.ORDER_NEW,
      title: "New order received",
      message: `Order ${order.order_number} was just placed${data.customer_name ? ` by ${data.customer_name}` : ""}.`,
      data,
    },
  ]);
}

/** Money received on an existing order, e.g. through its payment link. */
async function notifyOrderPaid(tenantId, order, { amountPaid, amountDue }) {
  const data = { ...orderData(order), amount_paid: amountPaid, amount_due: amountDue };
  const number = formatOrderNumber(order.order_number_prefix, order.order_number);
  const from = data.customer_name ? ` from ${data.customer_name}` : "";
  const owing = amountDue > 0 ? ` ${formatCentsAsDollars(amountDue)} still owing.` : "";
  await notifyMembers(tenantId, NOTIFICATION_EVENT.PAYMENTS_RECEIVED, [
    {
      type: NOTIFICATION_TYPE.ORDER_PAID,
      title: amountDue > 0 ? "Part payment received" : "Order paid",
      message: `${formatCentsAsDollars(amountPaid)} received${from} for order ${number}.${owing}`,
      data,
    },
  ]);
}

/** Money was captured but doesn't match the order, so it isn't paid yet. */
async function notifyPaymentReview(tenantId, order, payment) {
  const number = formatOrderNumber(order.order_number_prefix, order.order_number);
  await notifyMembers(tenantId, NOTIFICATION_EVENT.PAYMENT_REVIEWS, [
    {
      type: NOTIFICATION_TYPE.PAYMENT_REVIEW,
      title: "Payment needs review",
      message: `A payment for order ${number} doesn't match the amount due, so the order isn't marked paid.`,
      data: { ...orderData(order), payment_id: payment._id },
    },
  ]);
}

// One push for a batch: a sweep must not buzz a phone once per invoice.
const overdueSummary = (count) => ({
  title: "Invoices overdue",
  body: `${count} business invoices are past their due date.`,
  url: "/orders",
  tag: NOTIFICATION_TYPE.ORDER_OVERDUE,
});

/** Overdue account invoices for one tenant, one notification per invoice. */
async function notifyInvoicesOverdue(tenantId, orders) {
  await notifyMembers(
    tenantId,
    NOTIFICATION_EVENT.OVERDUE_INVOICES,
    orders.map((order) => {
      const data = orderData(order);
      return {
        type: NOTIFICATION_TYPE.ORDER_OVERDUE,
        title: "Invoice overdue",
        message: `Order ${order.order_number}${data.customer_name ? ` for ${data.customer_name}` : ""} is past its due date.`,
        data,
      };
    }),
    { summary: orders.length > 1 ? overdueSummary(orders.length) : null },
  );
}

const unreadChat = (tenantId, conversationId) => ({
  tenant_id: tenantId,
  type: NOTIFICATION_TYPE.CHAT_NEW,
  "data.conversation_id": String(conversationId),
  read_at: null,
});

/** A chat alert to the given staff; replaces their unread one for it. */
async function notifyChat(tenantId, userIds, { title, message, conversationId }) {
  const recipients = await optedIn(userIds, NOTIFICATION_EVENT.CHAT_MESSAGES);
  if (!recipients.length) return;
  await Notification.deleteMany({ ...unreadChat(tenantId, conversationId), user_id: { $in: recipients } });
  await deliver(tenantId, recipients, [
    { type: NOTIFICATION_TYPE.CHAT_NEW, title, message, data: { conversation_id: String(conversationId) } },
  ]);
}

/** Opening a chat also clears that person's alerts for it. */
async function markChatRead(tenantId, userId, conversationId) {
  await Notification.updateMany(
    { ...unreadChat(tenantId, conversationId), user_id: userId },
    { read_at: new Date() },
  );
}

/** Unread totals overall and per bell tab, from one grouped query. */
async function countUnreadByCategory(userId, tenantId) {
  const rows = await Notification.aggregate([
    // Aggregations skip Mongoose casting, so string ids must become ObjectIds.
    {
      $match: {
        user_id: new mongoose.Types.ObjectId(String(userId)),
        tenant_id: new mongoose.Types.ObjectId(String(tenantId)),
        read_at: null,
      },
    },
    { $group: { _id: "$type", count: { $sum: 1 } } },
  ]);
  const byType = new Map(rows.map((r) => [r._id, r.count]));
  const byCategory = Object.fromEntries(
    Object.entries(NOTIFICATION_CATEGORY_TYPES).map(([category, types]) => [
      category,
      types.reduce((sum, type) => sum + (byType.get(type) ?? 0), 0),
    ]),
  );
  return { total: rows.reduce((sum, r) => sum + r.count, 0), byCategory };
}

/** One page of a user's feed, optionally one bell tab's types only. */
async function listNotifications(userId, tenantId, { page, limit, skip, category }) {
  const filter = { user_id: userId, tenant_id: tenantId };
  if (category) filter.type = { $in: NOTIFICATION_CATEGORY_TYPES[category] };
  const [items, total, unread] = await Promise.all([
    Notification.find(filter).sort({ created_at: -1 }).skip(skip).limit(limit),
    Notification.countDocuments(filter),
    countUnreadByCategory(userId, tenantId),
  ]);
  return {
    items,
    total,
    unread_count: unread.total,
    unread_by_category: unread.byCategory,
    page,
    pageSize: limit,
    totalPages: Math.ceil(total / limit),
  };
}

async function markAsRead(notificationId, userId) {
  await Notification.updateOne(
    { _id: notificationId, user_id: userId, read_at: null },
    { read_at: new Date() },
  );
}

/** Marks the whole feed read, or one bell tab's types only. */
async function markAllAsRead(userId, tenantId, { category } = {}) {
  const filter = { user_id: userId, tenant_id: tenantId, read_at: null };
  if (category) filter.type = { $in: NOTIFICATION_CATEGORY_TYPES[category] };
  await Notification.updateMany(filter, { read_at: new Date() });
}

// Hydrated, not lean, so schema defaults fill users saved before prefs existed.
async function getNotificationPreferences(userId) {
  const user = await User.findById(userId).select("notification_preferences");
  return user ? user.toObject().notification_preferences : null;
}

/** Partial update: only the events and flags sent are changed. */
async function updateNotificationPreferences(userId, { events = {}, show_toasts }) {
  const set = Object.fromEntries(
    Object.entries(events).map(([key, on]) => [`notification_preferences.events.${key}`, on]),
  );
  if (show_toasts !== undefined) set["notification_preferences.show_toasts"] = show_toasts;
  const user = await User.findByIdAndUpdate(userId, { $set: set }, { returnDocument: "after", runValidators: true }).select(
    "notification_preferences",
  );
  return user ? user.toObject().notification_preferences : null;
}

module.exports = {
  notifyChat,
  markChatRead,
  notifyOrderPaid,
  notifyPaymentReview,
  notifyNewOrder,
  notifyInvoicesOverdue,
  listNotifications,
  markAsRead,
  markAllAsRead,
  getNotificationPreferences,
  updateNotificationPreferences,
};
