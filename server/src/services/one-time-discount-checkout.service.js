// services/one-time-discount-checkout.service.js
// Checkout side of one-time codes: validate, reserve, redeem and release.

const OneTimeDiscount = require("../models/OneTimeDiscount");
const { httpError } = require("../utils/http/httpError");
const { formatDollars } = require("../utils/currency");
const { logger } = require("../loaders/logging");
const {
  DISCOUNT_TYPE,
  DISCOUNT_SCOPE,
  ONE_TIME_DISCOUNT,
  ONE_TIME_DISCOUNT_STATUS: STATUS,
  ONE_TIME_DISCOUNT_EVENT: EVENT,
  ONE_TIME_DISCOUNT_MESSAGE: MESSAGE,
} = require("../constants/discount.constants");

const normalizeEmail = (email) => (email ? String(email).trim().toLowerCase() : null);

/** Appends to the capped history inside any update. */
const pushEvent = (event) => ({ events: { $each: [{ at: new Date(), ...event }], $slice: -ONE_TIME_DISCOUNT.EVENTS_MAX } });

// Held by another shopper's unpaid order; the same email may take it over.
const heldByOther = (doc, email) => Boolean(doc.reserved_order_id) && (!email || doc.reserved_email !== email);

/** The shopper-facing reason a code can't be used now, or null. */
function unusableMessage(doc, email) {
  if (doc.status === STATUS.REDEEMED) return MESSAGE.REDEEMED;
  if (doc.status === STATUS.DISABLED) return MESSAGE.DISABLED;
  if (email && heldByOther(doc, email)) return MESSAGE.IN_USE;
  return null;
}

/** Cents the cart needs: $10 off also needs a cart of at least $10. */
const requiredSpendCents = (doc) => Math.max(doc.minimum_order_cents ?? 0, doc.amount_off_cents ?? 0);

/** The pricing engine's view: storewide, off the whole subtotal. */
const toCheckoutDiscount = (doc) => ({
  _id: doc._id,
  one_time: true,
  name: ONE_TIME_DISCOUNT.NAME,
  code: doc.code,
  is_automatic: false,
  ...(doc.discount_type === DISCOUNT_TYPE.FIXED
    ? { discount_type: DISCOUNT_TYPE.FIXED, discount_value: doc.amount_off_cents / 100 }
    : { discount_type: DISCOUNT_TYPE.PERCENT, discount_value: doc.percent_off }),
  minimum_order: requiredSpendCents(doc) / 100,
  scope: DISCOUNT_SCOPE.STOREWIDE,
  min_order_number: null,
  max_order_number: null,
});

/** This store's code as a checkout discount; null when no such code. */
async function findCheckoutCode(tenantId, code, customerEmail) {
  const doc = await OneTimeDiscount.findOne({ tenant_id: tenantId, code }).lean();
  if (!doc) return null;
  const message = unusableMessage(doc, normalizeEmail(customerEmail));
  if (message) throw httpError(message, 400);
  return toCheckoutDiscount(doc);
}

const minimumSpendMessage = (discount) => MESSAGE.minimumSpend(formatDollars(Math.round(discount.minimum_order * 100)));

/** Why a reservation failed, re-read so the shopper gets the right message. */
async function reservationError(discountId, email) {
  const doc = await OneTimeDiscount.findById(discountId).lean();
  return httpError(doc ? (unusableMessage(doc, email) ?? MESSAGE.IN_USE) : MESSAGE.DISABLED, doc ? 409 : 400);
}

/** Holds the code for one unpaid order; atomic, so only one order wins. */
async function reserveForOrder(discount, { tenantId, orderId, customerEmail }) {
  const email = normalizeEmail(customerEmail);
  const previous = await OneTimeDiscount.findOneAndUpdate(
    {
      _id: discount._id,
      tenant_id: tenantId,
      status: STATUS.AVAILABLE,
      $or: [{ reserved_order_id: null }, { reserved_email: email }],
    },
    {
      $set: { reserved_order_id: orderId, reserved_email: email, reserved_at: new Date() },
      $push: pushEvent({ type: EVENT.RESERVED, order_id: orderId, email }),
    },
    { returnDocument: "before", projection: { reserved_order_id: 1 } },
  ).lean();
  if (!previous) throw await reservationError(discount._id, email);
  if (previous.reserved_order_id) {
    logger.info(`[one-time-discount] ${discount.code} moved from order ${previous.reserved_order_id} to ${orderId}`);
  }
}

/** Frees the hold an unpaid order had; a no-op once redeemed or moved on. */
async function releaseForOrder(order, note = null) {
  if (!order.one_time_discount_id) return;
  await OneTimeDiscount.updateOne(
    { _id: order.one_time_discount_id, status: STATUS.AVAILABLE, reserved_order_id: order._id },
    {
      $set: { reserved_order_id: null, reserved_email: null, reserved_at: null },
      $push: pushEvent({ type: EVENT.RELEASED, order_id: order._id, note }),
    },
  );
}

/** Marks the code used by a paid order; the first paid order wins. */
async function redeemForOrder(order) {
  if (!order.one_time_discount_id) return;
  const redeemed = await OneTimeDiscount.findOneAndUpdate(
    { _id: order.one_time_discount_id, tenant_id: order.tenant_id, status: STATUS.AVAILABLE },
    {
      $set: {
        status: STATUS.REDEEMED,
        redeemed_order_id: order._id,
        redeemed_at: new Date(),
        reserved_order_id: null,
        reserved_email: null,
        reserved_at: null,
      },
      $push: pushEvent({ type: EVENT.REDEEMED, order_id: order._id, email: normalizeEmail(order.customer?.email) }),
    },
  ).lean();
  if (redeemed) return;
  // Webhook retries land here harmlessly; another order's use is flagged.
  const doc = await OneTimeDiscount.findById(order.one_time_discount_id).select("redeemed_order_id code").lean();
  if (doc && String(doc.redeemed_order_id) !== String(order._id)) {
    logger.error(`[one-time-discount] ${doc.code} was already redeemed; order ${order._id} also paid with it`);
    await OneTimeDiscount.updateOne(
      { _id: doc._id },
      { $push: pushEvent({ type: EVENT.DUPLICATE_USE, order_id: order._id }) },
    );
  }
}

module.exports = {
  findCheckoutCode,
  requiredSpendCents,
  minimumSpendMessage,
  reserveForOrder,
  releaseForOrder,
  redeemForOrder,
  normalizeEmail,
  pushEvent,
};
