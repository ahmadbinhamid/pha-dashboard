// constants/order.constants.js

const ORDER_STATUS = Object.freeze({
  PENDING_PAYMENT: "pending_payment",
  // Part of the total collected, e.g. a deposit with the rest still due.
  PARTIALLY_PAID: "partially_paid",
  PAID: "paid",
  FULFILLED: "fulfilled",
  CANCELLED: "cancelled",
  REFUNDED: "refunded",
  PARTIALLY_REFUNDED: "partially_refunded",
});

// Where an order came from; every channel shares one collection.
const ORDER_CHANNEL = Object.freeze({
  STOREFRONT: "storefront",
  EBAY: "ebay",
  // Counter sale created by staff in the dashboard.
  MANUAL: "manual",
});

// Same names the dashboard shows.
const ORDER_CHANNEL_LABEL = Object.freeze({
  [ORDER_CHANNEL.STOREFRONT]: "Storefront",
  [ORDER_CHANNEL.EBAY]: "eBay",
  [ORDER_CHANNEL.MANUAL]: "In-Store",
});

// How the order reaches the customer; pickup has no address or shipping.
const ORDER_DELIVERY_METHOD = Object.freeze({
  DELIVERY: "delivery",
  PICKUP: "pickup",
  // Store's own driver: has an address but is never charged shipping.
  LOCAL_DELIVERY: "local_delivery",
});

// Human wording for emails and notices.
const ORDER_DELIVERY_METHOD_LABEL = Object.freeze({
  [ORDER_DELIVERY_METHOD.DELIVERY]: "Delivery",
  [ORDER_DELIVERY_METHOD.PICKUP]: "Pickup",
  [ORDER_DELIVERY_METHOD.LOCAL_DELIVERY]: "Local delivery",
});

// Local delivery is arranged by staff, so checkout never offers it.
const STOREFRONT_DELIVERY_METHODS = Object.freeze([ORDER_DELIVERY_METHOD.DELIVERY, ORDER_DELIVERY_METHOD.PICKUP]);

// Order-level payment position; PAYMENT_STATUS is one Payment's lifecycle.
const ORDER_PAYMENT_STATUS = Object.freeze({
  PENDING_PAYMENT: "pending_payment",
  PARTIALLY_PAID: "partially_paid",
  PAID: "paid",
  PARTIALLY_REFUNDED: "partially_refunded",
  REFUNDED: "refunded",
});

// Staff-editable lifecycle, independent of ORDER_PAYMENT_STATUS.
const ORDER_FULFILLMENT_STATUS = Object.freeze({
  PENDING: "pending",
  PROCESSING: "processing",
  ON_HOLD: "on_hold",
  COMPLETED: "completed",
  CANCELLED: "cancelled",
});

// Payment positions with money still owing on the order.
const UNPAID_ORDER_PAYMENT_STATUSES = Object.freeze([ORDER_PAYMENT_STATUS.PENDING_PAYMENT, ORDER_PAYMENT_STATUS.PARTIALLY_PAID]);

// Title cap for custom (order-only) lines entered at POS.
const CUSTOM_ORDER_ITEM_NAME_MAX = 200;

// Cap on the staff-entered order number (reference_number), not unique.
const ORDER_REFERENCE_NUMBER_MAX = 100;

// jsonerr.code on a 409 from an order edit, so the client can explain it.
const ORDER_EDIT_CONFLICT = Object.freeze({
  NOT_EDITABLE: "not_editable",
  PAYMENT_IN_FLIGHT: "payment_in_flight",
  PAYMENT_CHECK_FAILED: "payment_check_failed",
  VERSION_CONFLICT: "version_conflict",
});

// Never sent to the shopper: staff notes, audit trails and internal state.
const ORDER_STAFF_FIELDS = Object.freeze([
  "guest_access_token",
  "internal_notes",
  "has_stock_issue",
  "stock_issue_note",
  "refund_lock_at",
  "refund_lock_token",
  "external_buyer_username",
  "overdue_notified_at",
  "item_ids_migrated_at",
  "sales_person_id",
]);

module.exports = {
  ORDER_STAFF_FIELDS,
  ORDER_EDIT_CONFLICT,
  ORDER_STATUS,
  CUSTOM_ORDER_ITEM_NAME_MAX,
  ORDER_REFERENCE_NUMBER_MAX,
  UNPAID_ORDER_PAYMENT_STATUSES,
  ORDER_DELIVERY_METHOD_LABEL,
  ORDER_CHANNEL,
  ORDER_CHANNEL_LABEL,
  ORDER_DELIVERY_METHOD,
  STOREFRONT_DELIVERY_METHODS,
  ORDER_PAYMENT_STATUS,
  ORDER_FULFILLMENT_STATUS,
};
