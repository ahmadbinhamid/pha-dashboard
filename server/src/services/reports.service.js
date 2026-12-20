// services/reports.service.js
// Reports page: cents, Sydney days; profit is an upper bound without cost_price

const Order = require("../models/Order");
const Product = require("../models/Product");
const Category = require("../models/Category");
const { ORDER_STATUS, ORDER_CHANNEL } = require("../constants/order.constants");
const { excludeAbandonedCheckouts } = require("../utils/orderVisibility");
const { resolveRange, dayKey } = require("../utils/businessDays");
const { getInventoryValue, getInventoryValueByCategory } = require("./dashboard.service");

// A loss is no baseline: its % would show a bigger loss as growth.
function pctChange(current, previous) {
  if (!(previous > 0)) return null;
  return ((current - previous) / previous) * 100;
}

// Enough of each order for every report built from the same sales.
const SALES_FIELDS =
  "created_at channel total subtotal shipping_cost tax_amount discount_amount items customer customer_id sales_person_id order_number order_number_prefix payment_status fulfillment_status";

// Range + prior-window orders in one query, plus product cost/category.
async function fetchRangeOrdersWithProductInfo(tenantId, { until, previousSince }) {
  const orders = await Order.find({
    tenant_id: tenantId,
    status: { $ne: ORDER_STATUS.CANCELLED },
    created_at: { $gte: previousSince, $lt: until },
    ...excludeAbandonedCheckouts(),
  })
    .select(SALES_FIELDS)
    .lean();

  const productIds = new Set();
  for (const order of orders) {
    // Custom order-only lines have no product to look up.
    for (const item of order.items) if (item.product) productIds.add(String(item.product));
  }

  const products = await Product.find({ _id: { $in: Array.from(productIds) }, tenant_id: tenantId })
    .select("title sku cost_price categories")
    .lean();

  const productInfo = new Map(
    products.map((p) => [
      String(p._id),
      {
        title: p.title,
        sku: p.sku || null,
        costCents: p.cost_price == null ? null : Math.round(p.cost_price * 100),
        categoryId: p.categories?.[0] ? String(p.categories[0]) : null,
      },
    ]),
  );

  return { orders, productInfo };
}

function isCurrentPeriod(order, since) {
  return new Date(order.created_at) >= since;
}

function lineRevenueCents(item) {
  return item.unit_price * item.quantity - (item.discount_amount || 0);
}

// NOTE: custom lines count as items sold but stay out of margin (no cost).
function summarizeItems(items, productInfo) {
  let itemsSold = 0;
  let costCents = 0;
  let customRevenueCents = 0;
  for (const item of items) {
    itemsSold += item.quantity;
    if (item.is_custom) {
      customRevenueCents += lineRevenueCents(item);
      continue;
    }
    const info = productInfo.get(String(item.product));
    if (info?.costCents != null) costCents += info.costCents * item.quantity;
  }
  return { itemsSold, costCents, customRevenueCents };
}

// NOTE: shipping stays in the margin base as before; only custom lines leave.
function grossProfitCents({ revenueCents, costCents, customRevenueCents }) {
  return revenueCents - customRevenueCents - costCents;
}

function emptyBucket() {
  return { revenueCents: 0, orders: 0, itemsSold: 0, costCents: 0, customRevenueCents: 0 };
}

function addToBucket(bucket, order, { itemsSold, costCents, customRevenueCents }) {
  bucket.revenueCents += order.total;
  bucket.orders += 1;
  bucket.itemsSold += itemsSold;
  bucket.costCents += costCents;
  bucket.customRevenueCents += customRevenueCents;
}

// Summary (5 top metric cards)

/** `sales` skips the order query when the caller already loaded them. */
async function getSummary(tenantId, params = {}, sales = null) {
  const range = resolveRange(params);
  const { since, dayCount } = range;
  const { orders, productInfo } = sales ?? (await fetchRangeOrdersWithProductInfo(tenantId, range));

  const byDate = new Map(range.dayKeys.map((date) => [date, { date, ...emptyBucket() }]));

  const current = emptyBucket();
  const previous = emptyBucket();

  for (const order of orders) {
    const summary = summarizeItems(order.items, productInfo);
    addToBucket(isCurrentPeriod(order, since) ? current : previous, order, summary);

    if (isCurrentPeriod(order, since)) {
      const dayBucket = byDate.get(dayKey(order.created_at));
      if (dayBucket) addToBucket(dayBucket, order, summary);
    }
  }

  const avgOrderValueCents = current.orders > 0 ? Math.round(current.revenueCents / current.orders) : 0;
  const prevAvgOrderValueCents = previous.orders > 0 ? Math.round(previous.revenueCents / previous.orders) : 0;
  const currentGrossProfitCents = grossProfitCents(current);
  const prevGrossProfitCents = grossProfitCents(previous);

  const points = Array.from(byDate.values());

  return {
    range: { from: range.from, to: range.to, days: dayCount },
    revenueCents: current.revenueCents,
    revenueChangePct: pctChange(current.revenueCents, previous.revenueCents),
    orders: current.orders,
    ordersChangePct: pctChange(current.orders, previous.orders),
    itemsSold: current.itemsSold,
    itemsSoldChangePct: pctChange(current.itemsSold, previous.itemsSold),
    avgOrderValueCents,
    avgOrderValueChangePct: pctChange(avgOrderValueCents, prevAvgOrderValueCents),
    grossProfitCents: currentGrossProfitCents,
    grossProfitChangePct: pctChange(currentGrossProfitCents, prevGrossProfitCents),
    // Custom-line revenue left out of gross profit (no cost basis).
    excludedCustomRevenueCents: current.customRevenueCents,
    dailyRevenueCents: points.map((p) => p.revenueCents),
    dailyOrders: points.map((p) => p.orders),
    dailyItemsSold: points.map((p) => p.itemsSold),
    dailyGrossProfitCents: points.map(grossProfitCents),
  };
}

// Revenue by channel

async function getRevenueByChannel(tenantId, params = {}) {
  const range = resolveRange(params);
  const { orders } = await fetchRangeOrdersWithProductInfo(tenantId, range);

  const totals = new Map(Object.values(ORDER_CHANNEL).map((c) => [c, 0]));
  let grandTotalCents = 0;
  for (const order of orders) {
    if (!isCurrentPeriod(order, range.since)) continue;
    totals.set(order.channel, (totals.get(order.channel) || 0) + order.total);
    grandTotalCents += order.total;
  }

  return Array.from(totals.entries())
    .filter(([, cents]) => cents > 0)
    .map(([channel, revenueCents]) => ({
      channel,
      revenueCents,
      pct: grandTotalCents > 0 ? (revenueCents / grandTotalCents) * 100 : 0,
    }))
    .sort((a, b) => b.revenueCents - a.revenueCents);
}

// Top categories by revenue

async function getTopCategories(tenantId, params = {}, limit = 6) {
  const range = resolveRange(params);
  const { orders, productInfo } = await fetchRangeOrdersWithProductInfo(tenantId, range);

  const revenueByCategory = new Map();
  let grandTotalCents = 0;
  for (const order of orders) {
    if (!isCurrentPeriod(order, range.since)) continue;
    for (const item of order.items) {
      const revenueCents = lineRevenueCents(item);
      const categoryId = productInfo.get(String(item.product))?.categoryId || null;
      revenueByCategory.set(categoryId, (revenueByCategory.get(categoryId) || 0) + revenueCents);
      grandTotalCents += revenueCents;
    }
  }

  const categoryIds = Array.from(revenueByCategory.keys()).filter(Boolean);
  const categories = await Category.find({ _id: { $in: categoryIds }, tenant_id: tenantId }).select("name").lean();
  const nameById = new Map(categories.map((c) => [String(c._id), c.name]));

  return Array.from(revenueByCategory.entries())
    .map(([categoryId, revenueCents]) => ({
      categoryId,
      name: categoryId ? nameById.get(categoryId) || "Uncategorized" : "Uncategorized",
      revenueCents,
      pct: grandTotalCents > 0 ? (revenueCents / grandTotalCents) * 100 : 0,
    }))
    .sort((a, b) => b.revenueCents - a.revenueCents)
    .slice(0, limit);
}

// Sales performance by channel (table)

async function getSalesPerformanceByChannel(tenantId, params = {}) {
  const range = resolveRange(params);
  const { orders, productInfo } = await fetchRangeOrdersWithProductInfo(tenantId, range);

  const current = new Map(Object.values(ORDER_CHANNEL).map((c) => [c, emptyBucket()]));
  const previous = new Map(Object.values(ORDER_CHANNEL).map((c) => [c, emptyBucket()]));

  for (const order of orders) {
    const bucket = (isCurrentPeriod(order, range.since) ? current : previous).get(order.channel);
    if (!bucket) continue; // unknown channel value; ignore rather than crash
    addToBucket(bucket, order, summarizeItems(order.items, productInfo));
  }

  return Array.from(current.entries())
    .filter(([, c]) => c.orders > 0)
    .map(([channel, c]) => {
      const prev = previous.get(channel);
      return {
        channel,
        revenueCents: c.revenueCents,
        orders: c.orders,
        itemsSold: c.itemsSold,
        avgOrderValueCents: c.orders > 0 ? Math.round(c.revenueCents / c.orders) : 0,
        grossProfitCents: grossProfitCents(c),
        excludedCustomRevenueCents: c.customRevenueCents,
        trendPct: pctChange(c.revenueCents, prev.revenueCents),
      };
    })
    .sort((a, b) => b.revenueCents - a.revenueCents);
}

// Inventory turnover: COGS over today's stock value (no history is kept).
async function getInventoryTurnover(tenantId, params = {}) {
  const range = resolveRange(params);
  const { since, dayCount } = range;
  const { orders, productInfo } = await fetchRangeOrdersWithProductInfo(tenantId, range);
  const inventoryValueCents = Math.round((await getInventoryValue(tenantId)) * 100);

  const categoryIds = new Set();
  for (const info of productInfo.values()) if (info.categoryId) categoryIds.add(info.categoryId);
  const categories = await Category.find({ _id: { $in: Array.from(categoryIds) }, tenant_id: tenantId }).select("name").lean();
  const nameById = new Map(categories.map((c) => [String(c._id), c.name]));

  const byDate = new Map(
    range.dayKeys.map((date) => [date, { date, unitsMoved: 0, cogsCents: 0, cogsByCategoryCents: new Map() }]),
  );

  for (const order of orders) {
    if (!isCurrentPeriod(order, since)) continue;
    const key = dayKey(order.created_at);
    const bucket = byDate.get(key);
    if (!bucket) continue;
    for (const item of order.items) {
      // Custom lines were never stock, so they don't move inventory.
      if (item.is_custom) continue;
      const info = productInfo.get(String(item.product));
      const itemCostCents = info?.costCents != null ? info.costCents * item.quantity : 0;
      bucket.unitsMoved += item.quantity;
      bucket.cogsCents += itemCostCents;
      if (info?.categoryId) {
        bucket.cogsByCategoryCents.set(
          info.categoryId,
          (bucket.cogsByCategoryCents.get(info.categoryId) || 0) + itemCostCents,
        );
      }
    }
  }

  // Per-category stock value; a category with none falls back to the total.
  const valueByCategory = await getInventoryValueByCategory(tenantId);
  const categoryValueCents = new Map();
  for (const categoryId of categoryIds) {
    const dollars = valueByCategory.get(String(categoryId));
    if (dollars) categoryValueCents.set(categoryId, Math.round(dollars * 100));
  }

  let cumulativeCogsCents = 0;
  const cumulativeCogsByCategoryCents = new Map();
  const points = Array.from(byDate.values()).map((bucket, i) => {
    cumulativeCogsCents += bucket.cogsCents;
    const elapsedDays = i + 1;
    const turnoverRate = inventoryValueCents > 0 ? cumulativeCogsCents / inventoryValueCents : 0;
    const daysOfInventory = turnoverRate > 0 ? elapsedDays / turnoverRate : elapsedDays;

    const categoryRates = {};
    for (const [categoryId, cogsCents] of bucket.cogsByCategoryCents.entries()) {
      cumulativeCogsByCategoryCents.set(categoryId, (cumulativeCogsByCategoryCents.get(categoryId) || 0) + cogsCents);
    }
    for (const categoryId of categoryIds) {
      const catValueCents = categoryValueCents.get(categoryId) || inventoryValueCents;
      const catCumulativeCogsCents = cumulativeCogsByCategoryCents.get(categoryId) || 0;
      categoryRates[nameById.get(categoryId) || "Uncategorized"] = catValueCents > 0 ? catCumulativeCogsCents / catValueCents : 0;
    }

    return {
      date: bucket.date,
      unitsMoved: bucket.unitsMoved,
      cogsCents: bucket.cogsCents,
      turnoverRate,
      daysOfInventory,
      categoryRates,
    };
  });

  const categoryRanking = Array.from(categoryIds)
    .map((categoryId) => {
      const catValueCents = categoryValueCents.get(categoryId) || inventoryValueCents;
      const catCumulativeCogsCents = cumulativeCogsByCategoryCents.get(categoryId) || 0;
      const rate = catValueCents > 0 ? catCumulativeCogsCents / catValueCents : 0;
      return {
        name: nameById.get(categoryId) || "Uncategorized",
        turnoverRate: rate,
        daysOfInventory: rate > 0 ? dayCount / rate : dayCount,
      };
    })
    .sort((a, b) => b.turnoverRate - a.turnoverRate);

  const avgTurnoverRate = points.length > 0 ? points[points.length - 1].turnoverRate : 0;
  const avgDaysOfInventory = points.length > 0 ? points[points.length - 1].daysOfInventory : dayCount;
  const totalUnitsMoved = points.reduce((sum, p) => sum + p.unitsMoved, 0);

  return {
    points,
    categoryRanking,
    summary: {
      avgTurnoverRate,
      avgDaysOfInventory,
      fastestCategory: categoryRanking[0] || null,
      totalUnitsMoved,
      inventoryValueCents,
    },
  };
}

module.exports = {
  getSummary,
  getRevenueByChannel,
  getTopCategories,
  getSalesPerformanceByChannel,
  getInventoryTurnover,
  // Shared with report-detail.service.js, so every report adds up the same.
  fetchRangeOrdersWithProductInfo,
  isCurrentPeriod,
  lineRevenueCents,
  summarizeItems,
  grossProfitCents,
  emptyBucket,
  addToBucket,
  pctChange,
};
