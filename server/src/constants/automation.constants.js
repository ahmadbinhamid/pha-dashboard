// constants/automation.constants.js
// Always-on marketing emails: abandoned cart, welcome and win-back.

const { ORDER_STATUS, ORDER_CHANNEL } = require("./order.constants");

const AUTOMATION_KIND = Object.freeze({
  ABANDONED_CART: "abandoned_cart",
  WELCOME: "welcome",
  WIN_BACK: "win_back",
});

// late_hours: how long past its slot a send still goes (sweep downtime).
const AUTOMATION_DELAY = Object.freeze({
  [AUTOMATION_KIND.ABANDONED_CART]: { unit: "hours", min: 1, max: 72, default: 3, late_hours: 24 },
  [AUTOMATION_KIND.WELCOME]: { unit: "hours", min: 0, max: 168, default: 0, late_hours: 48 },
  [AUTOMATION_KIND.WIN_BACK]: { unit: "days", min: 30, max: 365, default: 90, late_hours: 14 * 24 },
});

const AUTOMATION_SEND_STATUS = Object.freeze({
  QUEUED: "queued",
  SENT: "sent",
  FAILED: "failed",
  SKIPPED: "skipped",
});

// A placed order only counts once money has changed hands.
const PURCHASED_ORDER_STATUSES = Object.freeze([
  ORDER_STATUS.PARTIALLY_PAID,
  ORDER_STATUS.PAID,
  ORDER_STATUS.FULFILLED,
  ORDER_STATUS.PARTIALLY_REFUNDED,
  ORDER_STATUS.REFUNDED,
]);

// eBay forbids contacting its buyers off-platform.
const WIN_BACK_CHANNELS = Object.freeze([ORDER_CHANNEL.STOREFRONT, ORDER_CHANNEL.MANUAL]);

const CHECKOUT_RECOVERY = Object.freeze({ MAX_ITEMS: 30, MAX_QUANTITY: 999, TTL_DAYS: 30 });
const AUTOMATION_SWEEP_BATCH = 200;
// Buttons linking here in a cart email go to the shopper's own saved cart.
const CART_LINK_PATH = "/cart";

module.exports = {
  AUTOMATION_KIND,
  AUTOMATION_DELAY,
  AUTOMATION_SEND_STATUS,
  PURCHASED_ORDER_STATUSES,
  WIN_BACK_CHANNELS,
  CHECKOUT_RECOVERY,
  AUTOMATION_SWEEP_BATCH,
  CART_LINK_PATH,
};
