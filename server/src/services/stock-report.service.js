// services/stock-report.service.js
// Stock that isn't selling: in hand now, with no recent sale.

const Order = require("../models/Order");
const Inventory = require("../models/Inventory");
const { ORDER_STATUS } = require("../constants/order.constants");
const { SLOW_STOCK_DAYS } = require("../constants/report.constants");
const { excludeAbandonedCheckouts } = require("../utils/orderVisibility");
const { tenantStockMatch } = require("./inventory.service");

/** Map of product id to its last sale date. */
async function lastSales(tenantId, productIds) {
  const rows = await Order.aggregate([
    {
      $match: {
        tenant_id: tenantId,
        status: { $ne: ORDER_STATUS.CANCELLED },
        ...excludeAbandonedCheckouts(),
        "items.product": { $in: productIds },
      },
    },
    { $unwind: "$items" },
    { $match: { "items.product": { $in: productIds } } },
    { $group: { _id: "$items.product", soldAt: { $max: "$created_at" } } },
  ]);
  return new Map(rows.map((r) => [String(r._id), r.soldAt]));
}

/** Products in stock without a sale in `days`, most money tied up first. */
async function getSlowStock(tenantId, { days = SLOW_STOCK_DAYS, now = new Date() } = {}) {
  const cutoff = new Date(now.getTime() - days * 86_400_000);
  const stocked = await Inventory.aggregate([
    tenantStockMatch(tenantId),
    { $group: { _id: "$product", units: { $sum: "$stock_count" } } },
    { $match: { units: { $gt: 0 } } },
    {
      $lookup: {
        from: "products",
        localField: "_id",
        foreignField: "_id",
        // New parts haven't had their chance to sell yet.
        pipeline: [
          { $match: { tenant_id: tenantId, deleted_at: null, created_at: { $lt: cutoff } } },
          { $project: { title: 1, sku: 1, price: 1 } },
        ],
        as: "product",
      },
    },
    { $unwind: "$product" },
  ]);

  const soldAt = await lastSales(tenantId, stocked.map((r) => r._id));
  return stocked
    .map(({ _id, units, product }) => ({
      productId: _id,
      title: product.title,
      sku: product.sku || null,
      units,
      valueCents: Math.round(units * (product.price || 0) * 100),
      lastSoldAt: soldAt.get(String(_id)) ?? null,
    }))
    .filter((r) => !r.lastSoldAt || r.lastSoldAt < cutoff)
    .sort((a, b) => b.valueCents - a.valueCents);
}

module.exports = { getSlowStock };
