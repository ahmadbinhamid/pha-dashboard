// services/payment-void.service.js
// Voids a manual payment recorded by mistake and re-derives the order status.

const paymentService = require("./payment.service");
const { acquireRefundLock, releaseRefundLock, recomputeLedger, httpError } = require("./refund.service");
const { PAYMENT_STATUS, PAYMENT_PROVIDER } = require("../constants/payment.constants");

/** Throws a user-facing 4xx when the payment can't be voided. */
async function assertVoidable(payment) {
  if (!payment) throw httpError("Payment not found", 404);
  if (payment.provider !== PAYMENT_PROVIDER.MANUAL) {
    throw httpError("Only manually recorded payments can be voided", 400);
  }
  if (payment.status !== PAYMENT_STATUS.SUCCEEDED) {
    throw httpError(`Only a succeeded payment can be voided (current status: ${payment.status})`, 409);
  }
  if (payment.amount_refunded > 0 || (await paymentService.paymentHasLiveRefunds(payment._id))) {
    throw httpError("This payment has refunds against it; void those refunds first", 409);
  }
}

async function voidManualPayment(orderId, paymentId, { reason, userId }, tenantId) {
  // Same lock as refunds, so a refund can't land on a payment being voided.
  const { order, token } = await acquireRefundLock(orderId, tenantId);
  try {
    const payment = await paymentService.findPaymentForOrder(paymentId, orderId, tenantId);
    await assertVoidable(payment);

    const voided = await paymentService.markManualPaymentVoided(paymentId, orderId, tenantId, { reason, userId });
    if (!voided) throw httpError("This payment changed while voiding it; refresh and try again", 409);

    order.payment = await paymentService.findLatestSucceededPaymentId(orderId);
    // Bumps __v so an in-flight line edit fails its version check.
    order.increment();
    await recomputeLedger(order);
    return voided;
  } finally {
    await releaseRefundLock(orderId, token);
  }
}

module.exports = { voidManualPayment };
