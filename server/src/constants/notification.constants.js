// constants/notification.constants.js
// Notification types, bell tabs and per-user opt-out events.

const { ORDER_CHANNEL } = require("./order.constants");

// Notification.type values; the dashboard bell reads them.
const NOTIFICATION_TYPE = Object.freeze({
  ORDER_NEW: "order.new",
  ORDER_PAID: "order.paid",
  ORDER_OVERDUE: "order.overdue",
  PAYMENT_REVIEW: "payment.review",
  CHAT_NEW: "chat.new",
});

// Bell tabs, each a group of types, so old rows need no category field.
const NOTIFICATION_CATEGORY_TYPES = Object.freeze({
  orders: Object.freeze([
    NOTIFICATION_TYPE.ORDER_NEW,
    NOTIFICATION_TYPE.ORDER_PAID,
    NOTIFICATION_TYPE.PAYMENT_REVIEW,
  ]),
  invoices: Object.freeze([NOTIFICATION_TYPE.ORDER_OVERDUE]),
  messages: Object.freeze([NOTIFICATION_TYPE.CHAT_NEW]),
});

// Keys of User.notification_preferences.events; a missing key means on.
const NOTIFICATION_EVENT = Object.freeze({
  STOREFRONT_ORDERS: "storefront_orders",
  EBAY_ORDERS: "ebay_orders",
  IN_STORE_ORDERS: "in_store_orders",
  PAYMENTS_RECEIVED: "payments_received",
  PAYMENT_REVIEWS: "payment_reviews",
  OVERDUE_INVOICES: "overdue_invoices",
  CHAT_MESSAGES: "chat_messages",
});

const NEW_ORDER_EVENT_BY_CHANNEL = Object.freeze({
  [ORDER_CHANNEL.STOREFRONT]: NOTIFICATION_EVENT.STOREFRONT_ORDERS,
  [ORDER_CHANNEL.EBAY]: NOTIFICATION_EVENT.EBAY_ORDERS,
  [ORDER_CHANNEL.MANUAL]: NOTIFICATION_EVENT.IN_STORE_ORDERS,
});

// What a member must be allowed to see before an event may alert them.
const NOTIFICATION_EVENT_PERMISSION = Object.freeze({
  [NOTIFICATION_EVENT.STOREFRONT_ORDERS]: "orders.view",
  [NOTIFICATION_EVENT.EBAY_ORDERS]: "orders.view",
  [NOTIFICATION_EVENT.IN_STORE_ORDERS]: "orders.view",
  [NOTIFICATION_EVENT.PAYMENTS_RECEIVED]: "orders.view",
  [NOTIFICATION_EVENT.OVERDUE_INVOICES]: "orders.view",
  [NOTIFICATION_EVENT.PAYMENT_REVIEWS]: "payments.view",
  [NOTIFICATION_EVENT.CHAT_MESSAGES]: "messages.view",
});

module.exports = {
  NOTIFICATION_TYPE,
  NOTIFICATION_CATEGORY_TYPES,
  NOTIFICATION_EVENT,
  NOTIFICATION_EVENT_PERMISSION,
  NEW_ORDER_EVENT_BY_CHANNEL,
};
