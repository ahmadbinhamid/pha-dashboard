// models/PendingReconciliation.js
// Confirmed stock drift for human review; auto-apply corrupted live stock.

const mongoose = require("mongoose");

const schema = new mongoose.Schema(
  {
    tenant_id: { type: mongoose.Schema.Types.ObjectId, ref: "Tenant", required: true, index: true },
    listing: { type: mongoose.Schema.Types.ObjectId, ref: "MarketplaceListing", required: true },
    sku: { type: String, required: true },
    local_qty: { type: Number, required: true },
    ebay_qty: { type: Number, required: true },
    delta: { type: Number, required: true },
    first_seen_at: { type: Date, default: Date.now },
    last_seen_at: { type: Date, default: Date.now },
    status: { type: String, enum: ["pending", "accepted", "rejected"], default: "pending" },
    resolved_by: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    resolved_at: { type: Date, default: null },
  },
  { timestamps: false, versionKey: false },
);

// One pending row per listing; resolved rows don't block a fresh drift row.
schema.index(
  { tenant_id: 1, listing: 1 },
  { unique: true, partialFilterExpression: { status: "pending" } },
);

module.exports = mongoose.model("PendingReconciliation", schema);
