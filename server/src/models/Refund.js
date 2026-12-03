// models/Refund.js
// Redesign fields (scope/lines/allocations) sit beside the legacy fields.

const { model, Schema } = require("mongoose");
const { buildSchema } = require("./base.model");
const { REFUND_REASON, REFUND_STATUS } = require("../constants/refund.constants");

// Per-item snapshot so the credit note survives later order edits.
const refundLineSchema = new Schema(
  {
    // orderItemSchema _id; optional while the redesign stays additive.
    order_item_id: { type: Schema.Types.ObjectId, default: null },
    sku: { type: String, default: null },
    name: { type: String, default: null }, // snapshot, for the credit note

    quantity: { type: Number, default: null, min: 1 },

    // All derived server-side from the order; never accepted from the client.
    unit_price: { type: Number, default: null }, // cents, GST-inclusive
    // Discounts kept apart so drift fixes can rebuild each item's cumulative.
    line_discount: { type: Number, default: 0 }, // this item's own discount_amount, apportioned to refundQuantity
    order_discount_share: { type: Number, default: 0 }, // this line's share of order.discount_amount, this refund only
    line_amount: { type: Number, default: null }, // gross - line_discount - order_discount_share
    gst_amount: { type: Number, default: null }, // line_amount / 11, or the exact residual

    restock: { type: Boolean, default: false },
    restock_applied_at: { type: Date, default: null },
    ebay_sync_status: {
      type: String,
      enum: ["not_applicable", "pending", "synced", "failed"],
      default: "not_applicable",
    },
    ebay_sync_error: { type: String, default: null },
  },
  { _id: false },
);

// Payment docs the money comes off; several when a refund spans payments.
const paymentAllocationSchema = new Schema(
  {
    payment: { type: Schema.Types.ObjectId, ref: "Payment", default: null },
    amount: { type: Number, default: null }, // cents
    provider: { type: String, default: null }, // snapshot of payment.provider
    // No default: write sites omit the key, since nulls collide across allocations.
    stripe_refund_id: { type: String },
    // Manual/eBay settle at once; Stripe starts false until the webhook confirms.
    settled: { type: Boolean, default: true }, // effects wait for every allocation
  },
  { _id: false },
);

const refundSchema = buildSchema({
  // Every unique/partial index below is compound with this.
  tenant_id: { type: Schema.Types.ObjectId, ref: "Tenant", required: true },

  // Legacy fields, still read/written by refund.service.js and Stripe code.
  payment: { type: Schema.Types.ObjectId, ref: "Payment", required: true },
  order: { type: Schema.Types.ObjectId, ref: "Order", required: true },

  stripe_refund_id: { type: String, default: null }, // null until Stripe confirms creation
  amount: { type: Number, required: true }, // cents

  reason: {
    type: String,
    enum: Object.values(REFUND_REASON),
    required: true,
  },
  status: {
    type: String,
    enum: Object.values(REFUND_STATUS),
    default: REFUND_STATUS.PENDING,
  },
  failure_reason: { type: String, default: null },

  // stripe_dashboard: refund first seen via webhook, issued directly in Stripe.
  initiated_via: {
    type: String,
    enum: ["admin_api", "stripe_dashboard", "manual"],
    default: "admin_api",
  },
  // Admin user who triggered the refund; null for "stripe_dashboard" refunds.
  initiated_by: { type: Schema.Types.ObjectId, ref: "User", default: null },

  payment_allocations: { type: [paymentAllocationSchema], default: [] },

  // required fields assume scripts/backfillRefundRedesign.js ran in this env
  refund_number: { type: String, required: true }, // "CN-00001", via Counter

  scope: {
    type: String,
    enum: ["full_order", "line_items", "amount"],
    required: true,
  },
  lines: { type: [refundLineSchema], default: [] },

  shipping_amount: { type: Number, default: 0 }, // cents, >= 0
  adjustment_amount: { type: Number, default: 0 }, // signed: + goodwill, - restocking fee

  // total_amount = sum(lines.line_amount) + shipping_amount + adjustment_amount
  items_amount: { type: Number, required: true, default: 0 },
  gst_amount: { type: Number, required: true, default: 0 }, // see refund-calculator for the drift/residual rule
  total_amount: { type: Number, required: true, min: 1 },

  internal_note: { type: String, default: null },

  // Marks the restock/eBay leg attempted; money is derived, so it's not guarded.
  effects_applied_at: { type: Date, default: null },

  // Per-attempt dedupe key; supersedes the over-strict pending-unique index.
  idempotency_key: { type: String, default: null },

  // Refund issued directly in Stripe: no line data, so it shows unallocated.
  needs_reconciliation: { type: Boolean, default: false },

  // Restock pushes eBay stock up, so admin must confirm the Seller Hub refund.
  ebay_refund_confirmed: { type: Boolean, default: false },

  // Reversal trail for failed-after-success or mistaken refunds; never delete.
  voided_at: { type: Date, default: null },
  voided_by: { type: Schema.Types.ObjectId, ref: "User", default: null },
  void_reason: { type: String, default: null },
});

// Stops concurrent charge.refunded webhooks inserting duplicate Refunds.
refundSchema.index(
  { tenant_id: 1, stripe_refund_id: 1 },
  // $type filter, not sparse: a null default is present, so sparse would E11000
  { unique: true, partialFilterExpression: { stripe_refund_id: { $type: "string" } } },
);

refundSchema.index({ payment: 1 }, { name: "payment_1" });

// DB backstop: one pending Refund per payment against double-submit races.
refundSchema.index(
  { tenant_id: 1, payment: 1 },
  {
    name: "payment_1_pending_unique",
    unique: true,
    partialFilterExpression: { status: REFUND_STATUS.PENDING },
  },
);

refundSchema.index({ order: 1, created_at: -1 });
refundSchema.index({ order: 1, status: 1 }); // applyRefundEffects' ledger recompute
refundSchema.index({ "payment_allocations.payment": 1 });
// $type filter, not sparse: legacy allocations store a literal null.
refundSchema.index(
  { tenant_id: 1, "payment_allocations.stripe_refund_id": 1 },
  { unique: true, partialFilterExpression: { "payment_allocations.stripe_refund_id": { $type: "string" } } },
);
// $type filter, not sparse: both fields default to null rather than unset.
refundSchema.index(
  { tenant_id: 1, idempotency_key: 1 },
  { unique: true, partialFilterExpression: { idempotency_key: { $type: "string" } } },
);
refundSchema.index(
  { tenant_id: 1, refund_number: 1 },
  { unique: true, partialFilterExpression: { refund_number: { $type: "string" } } },
);

module.exports = model("Refund", refundSchema);
