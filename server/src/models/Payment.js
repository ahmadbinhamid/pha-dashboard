// models/Payment.js
// Integer cents. stripe_client_secret is deliberately never persisted.

const { model, Schema } = require("mongoose");
const { buildSchema } = require("./base.model");
const { PAYMENT_PROVIDER, PAYMENT_METHOD, PAYMENT_STATUS } = require("../constants/payment.constants");

const paymentSchema = buildSchema({
  tenant_id: { type: Schema.Types.ObjectId, ref: "Tenant", required: true },
  order: { type: Schema.Types.ObjectId, ref: "Order", required: true },
  provider: {
    type: String,
    enum: Object.values(PAYMENT_PROVIDER),
    default: PAYMENT_PROVIDER.STRIPE,
  },
  // Only Stripe payments have one; uniqueness is in the compound index below.
  stripe_payment_intent_id: {
    type: String,
    required: function () {
      return this.provider === PAYMENT_PROVIDER.STRIPE;
    },
  },

  // Manual payments only; always null for Stripe (inherently a card).
  payment_method: {
    type: String,
    enum: [...Object.values(PAYMENT_METHOD), null],
    default: null,
  },

  amount: { type: Number, required: true }, // cents
  amount_refunded: { type: Number, default: 0 }, // cents
  currency: { type: String, required: true, default: "aud" },

  status: {
    type: String,
    enum: Object.values(PAYMENT_STATUS),
    default: PAYMENT_STATUS.PENDING,
  },

  card_brand: { type: String, default: null },
  card_last4: { type: String, default: null },
  failure_reason: { type: String, default: null },
  paid_at: { type: Date, default: null },

  // Set after order/stock side-effects, apart from SUCCEEDED, so retries resume.
  order_effects_applied_at: { type: Date, default: null },

  voided_at: { type: Date, default: null },
  voided_by: { type: Schema.Types.ObjectId, ref: "User", default: null },
  void_reason: { type: String, default: null },
});

// Payments list: tenant-scoped, newest first.
paymentSchema.index({ tenant_id: 1, created_at: -1 });
// Covers payment.service.js's { order } lookups, with or without the sort.
paymentSchema.index({ order: 1, created_at: -1 });
// Partial $type filter, not sparse: sparse still indexes explicit nulls.
paymentSchema.index(
  { tenant_id: 1, stripe_payment_intent_id: 1 },
  { unique: true, partialFilterExpression: { stripe_payment_intent_id: { $type: "string" } } },
);

module.exports = model("Payment", paymentSchema);
