// services/pending-reconciliation.service.js
// Human-review queue for eBay stock drift the poller won't auto-apply.

const PendingReconciliation = require("../models/PendingReconciliation");
const MarketplaceListing = require("../models/MarketplaceListing");
const { adjustStockForSku, fanOutMarketplaceInventory } = require("./inventory.service");
const { logger } = require("../loaders/logging");
const { ADJUSTMENT_TYPE } = require("../constants/inventory.constants");

// A repeat drift refreshes last_seen_at on the single open row.
async function upsertPending({ tenantId, listingId, sku, localQty, ebayQty }) {
  const delta = ebayQty - localQty;
  return PendingReconciliation.findOneAndUpdate(
    { tenant_id: tenantId, listing: listingId, status: "pending" },
    {
      $set: { sku, local_qty: localQty, ebay_qty: ebayQty, delta, last_seen_at: new Date() },
      $setOnInsert: { first_seen_at: new Date() },
    },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
  );
}

async function listPending(tenantId) {
  return PendingReconciliation.find({ tenant_id: tenantId, status: "pending" })
    .populate({ path: "listing", select: "product variant platform" })
    .sort({ last_seen_at: -1 });
}

async function findPendingById(id, tenantId) {
  return PendingReconciliation.findOne({ _id: id, tenant_id: tenantId, status: "pending" });
}

// Skips fan-out: eBay changed, so pushing would echo eBay's own number back.
async function acceptReconciliation(id, tenantId, userId) {
  const row = await findPendingById(id, tenantId);
  if (!row) return null;

  await adjustStockForSku(row.sku, row.delta, {
    reason: `Reconciliation accepted: eBay quantity changed directly on eBay (was ${row.local_qty}, now ${row.ebay_qty})`,
    type: ADJUSTMENT_TYPE.EBAY_MANUAL_ADJUSTMENT,
    userId,
    tenantId,
    skipMarketplaceFanOut: true,
  });

  await MarketplaceListing.updateOne(
    { _id: row.listing, tenant_id: tenantId },
    {
      $set: {
        // TODO(dual-write): drop ebay_synced_quantity after backfill.
        ebay_synced_quantity: row.ebay_qty,
        ebay_synced_at: new Date(),
        ebay_pending_reconcile_qty: null,
        synced_quantity: row.ebay_qty,
        synced_at: new Date(),
      },
    },
    // eBay-discriminator fields; a strict base-model update would drop them.
    { strict: false },
  );

  row.status = "accepted";
  row.resolved_by = userId;
  row.resolved_at = new Date();
  await row.save();
  return row;
}

// Merchant says eBay is wrong: push local stock back to overwrite it.
async function rejectReconciliation(id, tenantId, userId) {
  const row = await findPendingById(id, tenantId);
  if (!row) return null;

  row.status = "rejected";
  row.resolved_by = userId;
  row.resolved_at = new Date();
  await row.save();

  try {
    // Via fan-out so this re-push is fenced like every other push.
    const listing = await MarketplaceListing.findOne({ _id: row.listing, tenant_id: tenantId }).select("product variant");
    if (listing) {
      await fanOutMarketplaceInventory(listing.product, listing.variant, tenantId);
    }
  } catch (err) {
    logger.warn(`[pending-reconciliation.service] failed to enqueue re-push for rejected reconciliation ${id}: ${err.message}`);
  }

  return row;
}

module.exports = { upsertPending, listPending, findPendingById, acceptReconciliation, rejectReconciliation };
