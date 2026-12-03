// models/ChannelProcessedEvent.js
// Idempotency ledger for inbound marketplace order events.

const mongoose = require("mongoose");
const { MARKETPLACE_PLATFORM } = require("../constants/marketplace.constants");

const schema = new mongoose.Schema(
  {
    platform: { type: String, default: MARKETPLACE_PLATFORM.EBAY },
    orderId: { type: String, required: true },
    // Per line item: eBay notifies per SKU, so orderId-only dedup drops SKUs.
    sku: { type: String, required: true },
    quantity: { type: Number, default: null },
    action: { type: String, enum: ["deduction", "restock"], default: "deduction" },
    source: { type: String, enum: ["poller", "webhook"], default: "poller" },
    processedAt: { type: Date, default: Date.now },
  },
  { timestamps: false, versionKey: false },
);

// Each SKU of a multi-SKU order gets its own deduction and restock slot.
schema.index({ platform: 1, orderId: 1, sku: 1, action: 1 }, { unique: true });

// NOTE: legacy collection name kept; renaming needs a data migration.
const LEGACY_COLLECTION = "ebayprocessedorders";

module.exports = mongoose.model("ChannelProcessedEvent", schema, LEGACY_COLLECTION);
