// models/StripeProcessedEvent.js
// Stripe webhook idempotency: atomic create() + duplicate-key catch, no race.

const { model, Schema } = require("mongoose");

const schema = new Schema(
  {
    stripe_event_id: { type: String, required: true },
    type: { type: String, required: true },
    // Not needed for idempotency; kept for debugging.
    tenant_id: { type: Schema.Types.ObjectId, ref: "Tenant", default: null },
    processedAt: { type: Date, default: Date.now },
  },
  { timestamps: false, versionKey: false },
);

schema.index({ stripe_event_id: 1 }, { unique: true });

module.exports = model("StripeProcessedEvent", schema);
