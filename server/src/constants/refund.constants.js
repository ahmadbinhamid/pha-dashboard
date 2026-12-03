// constants/refund.constants.js

// Superset of the prior values, so historical docs need no migration.
const REFUND_REASON = Object.freeze({
  // Goods returned: UI pre-checks restock; the server never infers it.
  CUSTOMER_RETURN: "customer_return",
  ORDER_CANCELLED: "order_cancelled",
  WRONG_ITEM_SENT: "wrong_item_sent",
  // Goods not returned or unsellable; restock defaults OFF in the UI.
  DAMAGED_ON_ARRIVAL: "damaged_on_arrival",
  CUSTOMER_REQUEST: "customer_request",
  GOODWILL: "goodwill",
  PRICE_ADJUSTMENT: "price_adjustment",
  DUPLICATE_PAYMENT: "duplicate_payment",
  FRAUD_SUSPECTED: "fraud_suspected",
  PAYMENT_ERROR: "payment_error",
  OTHER: "other", // refunds issued directly from the Stripe dashboard
});

// UI default only; the server restocks solely from each line's restock flag.
const RESTOCK_DEFAULT_REASONS = new Set([
  REFUND_REASON.CUSTOMER_RETURN,
  REFUND_REASON.ORDER_CANCELLED,
  REFUND_REASON.WRONG_ITEM_SENT,
]);

const REFUND_STATUS = Object.freeze({
  PENDING: "pending", // record written, money not yet moved
  PROCESSING: "processing", // Stripe accepted, awaiting webhook confirmation
  SUCCEEDED: "succeeded",
  FAILED: "failed",
  CANCELED: "canceled", // Stripe refund canceled before settling
  VOIDED: "voided", // reversed by an admin after succeeding; never hard-deleted
});

module.exports = { REFUND_REASON, RESTOCK_DEFAULT_REASONS, REFUND_STATUS };
