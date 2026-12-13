// utils/paymentStatus.js

const { ORDER_STATUS, ORDER_PAYMENT_STATUS } = require("../constants/order.constants");

// Pure; caller supplies totalPaid (payment.service#getTotalPaidForOrder).
function derivePaymentStatus(totalPaidCents, orderTotalCents) {
  if (totalPaidCents <= 0) return ORDER_STATUS.PENDING_PAYMENT;
  if (totalPaidCents >= orderTotalCents) return ORDER_STATUS.PAID;
  return ORDER_STATUS.PARTIALLY_PAID;
}

// Credit notes shrink what's owed; any shortfall left still reads as unpaid.
function deriveLedgerPaymentStatus({ total, netPaid, refunded }) {
  if (refunded <= 0) return derivePaymentStatus(netPaid, total);
  if (getAmountOwed({ total, netPaid, refunded }) > 0) return derivePaymentStatus(netPaid, total - refunded);
  return refunded >= total ? ORDER_PAYMENT_STATUS.REFUNDED : ORDER_PAYMENT_STATUS.PARTIALLY_REFUNDED;
}

/** Still owed once credit notes are deducted; refunds are never re-billed. */
function getAmountOwed({ total, netPaid, refunded }) {
  return Math.max(0, total - refunded - netPaid);
}

// Legacy status rollup; must match refund.service.js's rule.
function deriveLegacyOrderStatus(fulfillmentStatus, paymentStatus) {
  if (
    fulfillmentStatus === "completed" &&
    paymentStatus !== ORDER_PAYMENT_STATUS.REFUNDED &&
    paymentStatus !== ORDER_PAYMENT_STATUS.PARTIALLY_REFUNDED
  ) {
    return ORDER_STATUS.FULFILLED;
  }
  if (fulfillmentStatus === "cancelled") return ORDER_STATUS.CANCELLED;
  return paymentStatus;
}

module.exports = { derivePaymentStatus, deriveLedgerPaymentStatus, getAmountOwed, deriveLegacyOrderStatus };
