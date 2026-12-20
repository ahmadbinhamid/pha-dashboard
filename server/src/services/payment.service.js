// services/payment.service.js

const Payment = require("../models/Payment");
const Refund = require("../models/Refund");
const { PAYMENT_STATUS, PAYMENT_PROVIDER } = require("../constants/payment.constants");
const { REFUND_STATUS } = require("../constants/refund.constants");
const { dayRangeFilter } = require("../utils/date");
const { deriveLedgerPaymentStatus, getAmountOwed } = require("../utils/paymentStatus");
const { findOrderIdsMatchingSearch } = require("./order-search.service");

// Collected so far: succeeded payments, each net of its own refunds.
async function getTotalPaidForOrder(orderId) {
  const payments = await Payment.find({ order: orderId, status: PAYMENT_STATUS.SUCCEEDED })
    .select("amount amount_refunded")
    .lean();
  return payments.reduce((sum, p) => sum + Math.max(0, p.amount - (p.amount_refunded || 0)), 0);
}

/** Net paid (succeeded only) and refunded (any status) from loaded payments. */
function sumPaymentTotals(payments) {
  return payments.reduce(
    (acc, p) => {
      const refunded = p.amount_refunded || 0;
      if (p.status === PAYMENT_STATUS.SUCCEEDED) acc.netPaid += Math.max(0, p.amount - refunded);
      acc.refunded += refunded;
      return acc;
    },
    { netPaid: 0, refunded: 0 },
  );
}

async function getPaymentTotalsForOrder(orderId) {
  const payments = await Payment.find({ order: orderId }).select("amount amount_refunded status").lean();
  return sumPaymentTotals(payments);
}

/** Map of order id to its payment totals, one query for the whole list. */
async function getPaymentTotalsForOrders(orderIds) {
  const payments = await Payment.find({ order: { $in: orderIds } }).select("order amount amount_refunded status").lean();
  const byOrder = new Map();
  for (const p of payments) byOrder.set(String(p.order), [...(byOrder.get(String(p.order)) ?? []), p]);
  return new Map(orderIds.map((id) => [String(id), sumPaymentTotals(byOrder.get(String(id)) ?? [])]));
}

/** payment_status from the order's current payments and credit notes. */
async function getOrderPaymentStatus(order) {
  const totals = await getPaymentTotalsForOrder(order._id);
  return deriveLedgerPaymentStatus({ total: order.total, ...totals });
}

// What a new intent bills; pending or cancelled attempts don't count as paid.
async function getAmountDueForOrder(order) {
  const totals = await getPaymentTotalsForOrder(order._id);
  return getAmountOwed({ total: order.total, ...totals });
}

// Refunded so far, any status; tells "still owed" from "refunded".
async function getTotalRefundedForOrder(orderId) {
  const payments = await Payment.find({ order: orderId });
  return payments.reduce((sum, p) => sum + (p.amount_refunded || 0), 0);
}

// Full payment history for an order, newest first.
async function getPaymentsForOrder(orderId) {
  return Payment.find({ order: orderId }).sort({ created_at: -1 });
}

// "method" is a provider (stripe, ebay) or a manual payment_method.
function methodFilter(method) {
  if (method === PAYMENT_PROVIDER.STRIPE || method === PAYMENT_PROVIDER.EBAY) return { provider: method };
  return { provider: PAYMENT_PROVIDER.MANUAL, payment_method: method };
}

/** Mongo filter for the payments list; its stats count the same payments. */
async function buildPaymentListFilter({ status, method, from, to, search } = {}, tenantId) {
  const filter = { tenant_id: tenantId };
  if (status) filter.status = status;
  if (method) Object.assign(filter, methodFilter(method));
  const createdAt = dayRangeFilter(from, to);
  if (createdAt) filter.created_at = createdAt;
  // Searchable fields live on the order, so match orders first.
  if (search) filter.order = { $in: await findOrderIdsMatchingSearch(search, tenantId) };
  return filter;
}

async function listPayments({ page = 1, limit = 20, skip = 0, ...filters } = {}, tenantId) {
  const filter = await buildPaymentListFilter(filters, tenantId);

  const [items, total] = await Promise.all([
    Payment.find(filter)
      .sort({ created_at: -1 })
      .skip(skip)
      .limit(limit)
      .populate(
        "order",
        "order_number order_number_prefix invoice_number invoice_number_prefix customer total status"
      ),
    Payment.countDocuments(filter),
  ]);

  return {
    items,
    total,
    page,
    pageSize: limit,
    totalPages: Math.ceil(total / limit),
  };
}

const sumField = (field) => ({ $group: { _id: null, cents: { $sum: field }, count: { $sum: 1 } } });

// One $facet round-trip; "collected" is succeeded money net of refunds.
async function getPaymentStats(filters, tenantId) {
  const [result] = await Payment.aggregate([
    { $match: await buildPaymentListFilter(filters, tenantId) },
    {
      $facet: {
        collected: [
          { $match: { status: PAYMENT_STATUS.SUCCEEDED } },
          sumField({ $subtract: ["$amount", { $ifNull: ["$amount_refunded", 0] }] }),
        ],
        refunded: [{ $match: { amount_refunded: { $gt: 0 } } }, sumField("$amount_refunded")],
        pending: [
          { $match: { status: { $in: [PAYMENT_STATUS.PENDING, PAYMENT_STATUS.REQUIRES_ACTION] } } },
          sumField("$amount"),
        ],
        failed: [
          { $match: { status: { $in: [PAYMENT_STATUS.FAILED, PAYMENT_STATUS.CANCELED] } } },
          { $count: "count" },
        ],
      },
    },
  ]);

  return {
    collectedCents: result.collected[0]?.cents ?? 0,
    collectedCount: result.collected[0]?.count ?? 0,
    refundedCents: result.refunded[0]?.cents ?? 0,
    refundedCount: result.refunded[0]?.count ?? 0,
    pendingCents: result.pending[0]?.cents ?? 0,
    pendingCount: result.pending[0]?.count ?? 0,
    failedCount: result.failed[0]?.count ?? 0,
  };
}

async function getPaymentWithRefunds(paymentId, tenantId) {
  const payment = await Payment.findOne({ _id: paymentId, tenant_id: tenantId })
    .populate("order")
    .populate("voided_by", "first_name last_name");
  if (!payment) return null;

  const refunds = await Refund.find({ payment: payment._id }).sort({ created_at: -1 });
  return { ...payment.toObject(), refunds };
}

// Refunds that moved, or may still move, money against this payment.
const LIVE_REFUND_STATUSES = [REFUND_STATUS.PENDING, REFUND_STATUS.PROCESSING, REFUND_STATUS.SUCCEEDED];

async function paymentHasLiveRefunds(paymentId) {
  const exists = await Refund.exists({
    status: { $in: LIVE_REFUND_STATUSES },
    $or: [{ payment: paymentId }, { "payment_allocations.payment": paymentId }],
  });
  return Boolean(exists);
}

/** Atomically voids an unrefunded manual payment; null if it no longer fits. */
async function markManualPaymentVoided(paymentId, orderId, tenantId, { reason, userId }) {
  return Payment.findOneAndUpdate(
    {
      _id: paymentId,
      order: orderId,
      tenant_id: tenantId,
      provider: PAYMENT_PROVIDER.MANUAL,
      status: PAYMENT_STATUS.SUCCEEDED,
      amount_refunded: 0,
    },
    {
      $set: {
        status: PAYMENT_STATUS.VOIDED,
        voided_at: new Date(),
        voided_by: userId || null,
        void_reason: reason,
      },
    },
    { returnDocument: "after" },
  );
}

/** Whether money already came in on this order before `payment`. */
async function hasEarlierPayment(payment) {
  return Boolean(
    await Payment.exists({ order: payment.order, _id: { $ne: payment._id }, status: PAYMENT_STATUS.SUCCEEDED }),
  );
}

async function findPaymentForOrder(paymentId, orderId, tenantId) {
  return Payment.findOne({ _id: paymentId, order: orderId, tenant_id: tenantId });
}

async function findLatestSucceededPaymentId(orderId) {
  const latest = await Payment.findOne({ order: orderId, status: PAYMENT_STATUS.SUCCEEDED })
    .sort({ created_at: -1 })
    .select("_id");
  return latest?._id ?? null;
}

module.exports = {
  listPayments,
  getPaymentStats,
  getPaymentWithRefunds,
  getTotalPaidForOrder,
  getAmountDueForOrder,
  hasEarlierPayment,
  sumPaymentTotals,
  getPaymentTotalsForOrder,
  getPaymentTotalsForOrders,
  getOrderPaymentStatus,
  getTotalRefundedForOrder,
  getPaymentsForOrder,
  paymentHasLiveRefunds,
  markManualPaymentVoided,
  findPaymentForOrder,
  findLatestSucceededPaymentId,
};
