// services/report-detail.service.js
// One table per report, shared by the page, the PDF, Excel and the email.

const Order = require("../models/Order");
const User = require("../models/User");
const Category = require("../models/Category");
const Payment = require("../models/Payment");
const Refund = require("../models/Refund");
const { ORDER_CHANNEL, ORDER_CHANNEL_LABEL } = require("../constants/order.constants");
const { PAYMENT_STATUS, PAYMENT_PROVIDER } = require("../constants/payment.constants");
const { REFUND_STATUS } = require("../constants/refund.constants");
const { REPORT, COLUMN_TYPE, REPORT_ROW_LIMIT, SLOW_STOCK_DAYS } = require("../constants/report.constants");
const { formatOrderNumber, formatInvoiceNumber } = require("../utils/orderNumberFormat");
const { awaitingPayment, excludeAbandonedCheckouts } = require("../utils/orderVisibility");
const { getAmountOwed } = require("../utils/paymentStatus");
const { resolveRange, dayKey } = require("../utils/businessDays");
const { getPaymentTotalsForOrders } = require("./payment.service");
const { getCriticalStock } = require("./dashboard.service");
const { getSlowStock } = require("./stock-report.service");
const sales = require("./reports.service");

const { TEXT, DATE, NUMBER, MONEY, PERCENT } = COLUMN_TYPE;
const DAY_MS = 86_400_000;

const col = (key, label, type = TEXT) => ({ key, label, type });
const sumOf = (rows, key) => rows.reduce((sum, r) => sum + (r[key] ?? 0), 0);
const sumKeys = (rows, keys) => Object.fromEntries(keys.map((key) => [key, sumOf(rows, key)]));
const share = (part, whole) => (whole > 0 ? (part / whole) * 100 : 0);
const byRevenue = (a, b) => b.revenue - a.revenue;
const humanize = (key) => String(key || "").replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());

/** Runs `load` on first use, so reports in one export share each query. */
function once(load) {
  let pending = null;
  return () => (pending ??= load());
}

async function loadPeople(tenantId, { orders }) {
  const ids = [...new Set(orders.map((o) => o.sales_person_id).filter(Boolean).map(String))];
  // Former staff keep their name against the sales they made.
  const users = await User.find({ _id: { $in: ids } }).setOptions({ withDeleted: true }).select("first_name last_name").lean();
  return new Map(users.map((u) => [String(u._id), `${u.first_name} ${u.last_name}`.trim()]));
}

/** Date range plus lazily loaded sales, for building one or many reports. */
function createReportContext(tenantId, params = {}) {
  const range = resolveRange(params);
  const loadSales = once(() => sales.fetchRangeOrdersWithProductInfo(tenantId, range));
  return {
    tenantId,
    params,
    range,
    sales: loadSales,
    people: once(async () => loadPeople(tenantId, await loadSales())),
  };
}

const salesPersonName = (order, people) => {
  if (order.sales_person_id) return people.get(String(order.sales_person_id)) ?? "Former team member";
  return order.channel === ORDER_CHANNEL.MANUAL ? "Not recorded" : "Online (no salesperson)";
};

const discountOf = (order) => (order.discount_amount || 0) + order.items.reduce((sum, i) => sum + (i.discount_amount || 0), 0);

// Sales grouped by `keyOf`, beside the same group in the period before.
async function groupSales(ctx, keyOf, labelOf) {
  const { orders, productInfo } = await ctx.sales();
  const groups = new Map();
  for (const order of orders) {
    const key = keyOf(order);
    if (!groups.has(key)) groups.set(key, { name: labelOf(order), current: sales.emptyBucket(), previous: sales.emptyBucket() });
    const group = groups.get(key);
    const bucket = sales.isCurrentPeriod(order, ctx.range.since) ? group.current : group.previous;
    sales.addToBucket(bucket, order, sales.summarizeItems(order.items, productInfo));
  }

  const active = [...groups.values()].filter((g) => g.current.orders > 0);
  const total = active.reduce((sum, g) => sum + g.current.revenueCents, 0);
  return active
    .map(({ name, current, previous }) => ({
      name,
      orders: current.orders,
      items: current.itemsSold,
      revenue: current.revenueCents,
      share: share(current.revenueCents, total),
      average: Math.round(current.revenueCents / current.orders),
      profit: sales.grossProfitCents(current),
      change: sales.pctChange(current.revenueCents, previous.revenueCents),
    }))
    .sort(byRevenue);
}

const groupColumns = (label) => [
  col("name", label),
  col("orders", "Orders", NUMBER),
  col("items", "Items", NUMBER),
  col("revenue", "Revenue", MONEY),
  col("share", "Share", PERCENT),
  col("average", "Avg order", MONEY),
  col("profit", "Gross profit", MONEY),
  col("change", "vs previous", PERCENT),
];

const groupTotals = (rows) => {
  const totals = sumKeys(rows, ["orders", "items", "revenue", "profit"]);
  return { ...totals, average: totals.orders ? Math.round(totals.revenue / totals.orders) : 0 };
};

const currentOrders = async (ctx) => (await ctx.sales()).orders.filter((o) => sales.isCurrentPeriod(o, ctx.range.since));

async function salesByDay(ctx) {
  const { productInfo } = await ctx.sales();
  const days = new Map(
    ctx.range.dayKeys.map((date) => [date, { date, orders: 0, items: 0, discounts: 0, shipping: 0, gst: 0, revenue: 0, profit: 0 }]),
  );
  for (const order of await currentOrders(ctx)) {
    const day = days.get(dayKey(order.created_at));
    if (!day) continue;
    const { itemsSold, costCents, customRevenueCents } = sales.summarizeItems(order.items, productInfo);
    day.orders += 1;
    day.items += itemsSold;
    day.discounts += discountOf(order);
    day.shipping += order.shipping_cost || 0;
    day.gst += order.tax_amount || 0;
    day.revenue += order.total;
    day.profit += sales.grossProfitCents({ revenueCents: order.total, costCents, customRevenueCents });
  }
  const rows = [...days.values()];
  return { rows, totals: sumKeys(rows, ["orders", "items", "discounts", "shipping", "gst", "revenue", "profit"]) };
}

async function salesByPerson(ctx) {
  const people = await ctx.people();
  const name = (order) => salesPersonName(order, people);
  const rows = await groupSales(ctx, (o) => String(o.sales_person_id ?? name(o)), name);
  return { rows, totals: groupTotals(rows) };
}

async function salesByChannel(ctx) {
  const rows = await groupSales(ctx, (o) => o.channel, (o) => ORDER_CHANNEL_LABEL[o.channel] ?? o.channel);
  return { rows, totals: groupTotals(rows) };
}

async function topProducts(ctx) {
  const { productInfo } = await ctx.sales();
  const products = new Map();
  for (const order of await currentOrders(ctx)) {
    for (const item of order.items) {
      const info = item.is_custom ? null : productInfo.get(String(item.product));
      const key = item.is_custom ? `custom:${item.name.trim().toLowerCase()}` : String(item.product);
      const row = products.get(key) ?? { name: info?.title ?? item.name, sku: info?.sku ?? item.sku ?? null, units: 0, revenue: 0, unitCost: info?.costCents ?? null };
      row.units += item.quantity;
      row.revenue += sales.lineRevenueCents(item);
      products.set(key, row);
    }
  }
  const total = sumOf([...products.values()], "revenue");
  const rows = [...products.values()]
    .map(({ unitCost, ...row }) => {
      // No cost price means the profit is unknown, not the whole sale.
      const cost = unitCost == null ? null : unitCost * row.units;
      const profit = cost == null ? null : row.revenue - cost;
      return { ...row, share: share(row.revenue, total), cost, profit, margin: profit == null || row.revenue <= 0 ? null : share(profit, row.revenue) };
    })
    .sort((a, b) => byRevenue(a, b) || b.units - a.units);
  return { rows, totals: sumKeys(rows, ["units", "revenue", "cost", "profit"]) };
}

async function salesByCategory(ctx) {
  const { productInfo } = await ctx.sales();
  const groups = new Map();
  for (const order of await currentOrders(ctx)) {
    for (const item of order.items) {
      const id = productInfo.get(String(item.product))?.categoryId ?? null;
      const row = groups.get(id) ?? { units: 0, revenue: 0 };
      row.units += item.quantity;
      row.revenue += sales.lineRevenueCents(item);
      groups.set(id, row);
    }
  }
  const ids = [...groups.keys()].filter(Boolean);
  const categories = await Category.find({ _id: { $in: ids }, tenant_id: ctx.tenantId }).select("name").lean();
  const names = new Map(categories.map((c) => [String(c._id), c.name]));
  const total = sumOf([...groups.values()], "revenue");
  const rows = [...groups.entries()]
    .map(([id, row]) => ({ name: names.get(id) ?? "Uncategorized", ...row, share: share(row.revenue, total) }))
    .sort(byRevenue);
  return { rows, totals: sumKeys(rows, ["units", "revenue"]) };
}

async function topCustomers(ctx) {
  const customers = new Map();
  for (const order of await currentOrders(ctx)) {
    const { name, company_name, email } = order.customer;
    const key = String(order.customer_id ?? email ?? name);
    const row = customers.get(key) ?? { name, company: company_name ?? null, email: email ?? null, orders: 0, revenue: 0, last_order: order.created_at };
    row.orders += 1;
    row.revenue += order.total;
    if (order.created_at > row.last_order) row.last_order = order.created_at;
    customers.set(key, row);
  }
  const rows = [...customers.values()].map((r) => ({ ...r, average: Math.round(r.revenue / r.orders) })).sort(byRevenue);
  return { rows, totals: sumKeys(rows, ["orders", "revenue"]) };
}

async function orderList(ctx) {
  const people = await ctx.people();
  const rows = (await currentOrders(ctx))
    .sort((a, b) => b.created_at - a.created_at)
    .map((o) => ({
      number: formatOrderNumber(o.order_number_prefix, o.order_number),
      date: o.created_at,
      customer: o.customer.company_name || o.customer.name,
      channel: ORDER_CHANNEL_LABEL[o.channel] ?? o.channel,
      person: o.sales_person_id ? salesPersonName(o, people) : null,
      items: o.items.reduce((sum, i) => sum + i.quantity, 0),
      payment: humanize(o.payment_status),
      fulfilment: humanize(o.fulfillment_status),
      total: o.total,
    }));
  return { rows, totals: sumKeys(rows, ["items", "total"]) };
}

const methodLabel = ({ provider, payment_method }) => {
  if (provider === PAYMENT_PROVIDER.STRIPE) return "Card (Stripe)";
  if (provider === PAYMENT_PROVIDER.EBAY) return "eBay";
  return payment_method === "efpos" ? "EFTPOS" : humanize(payment_method || "other");
};

async function paymentsByMethod({ tenantId, range }) {
  const within = { $gte: range.since, $lt: range.until };
  const groups = await Payment.aggregate([
    {
      $match: {
        tenant_id: tenantId,
        status: PAYMENT_STATUS.SUCCEEDED,
        $or: [{ paid_at: within }, { paid_at: null, created_at: within }],
      },
    },
    {
      $group: {
        _id: { provider: "$provider", payment_method: "$payment_method" },
        count: { $sum: 1 },
        collected: { $sum: "$amount" },
        refunded: { $sum: { $ifNull: ["$amount_refunded", 0] } },
      },
    },
    { $sort: { collected: -1 } },
  ]);
  const rows = groups.map(({ _id, ...g }) => ({ method: methodLabel(_id), ...g, net: g.collected - g.refunded }));
  return { rows, totals: sumKeys(rows, ["count", "collected", "refunded", "net"]) };
}

async function refundList({ tenantId, range }) {
  const refunds = await Refund.find({
    tenant_id: tenantId,
    status: REFUND_STATUS.SUCCEEDED,
    created_at: { $gte: range.since, $lt: range.until },
  })
    .select("refund_number created_at reason total_amount order")
    .populate("order", "order_number order_number_prefix customer.name customer.company_name")
    .sort({ created_at: -1 })
    .lean();
  const rows = refunds.map((r) => ({
    number: r.refund_number,
    date: r.created_at,
    order: r.order ? formatOrderNumber(r.order.order_number_prefix, r.order.order_number) : null,
    customer: r.order?.customer?.company_name || r.order?.customer?.name || null,
    reason: humanize(r.reason),
    amount: r.total_amount,
  }));
  return { rows, totals: sumKeys(rows, ["amount"]) };
}

async function unpaidInvoices({ tenantId }, now = new Date()) {
  const orders = await Order.find({ tenant_id: tenantId, ...awaitingPayment(), ...excludeAbandonedCheckouts() })
    .select("invoice_number invoice_number_prefix customer created_at due_date total")
    .lean();
  const totalsByOrder = await getPaymentTotalsForOrders(orders.map((o) => o._id));
  const rows = orders
    .map((o) => {
      const { netPaid, refunded } = totalsByOrder.get(String(o._id));
      return {
        invoice: formatInvoiceNumber(o.invoice_number_prefix, o.invoice_number),
        customer: o.customer.company_name || o.customer.name,
        date: o.created_at,
        due: o.due_date ?? null,
        overdue: o.due_date && o.due_date < now ? Math.floor((now - o.due_date) / DAY_MS) : 0,
        total: o.total,
        paid: netPaid,
        owing: getAmountOwed({ total: o.total, netPaid, refunded }),
      };
    })
    .filter((r) => r.owing > 0)
    .sort((a, b) => b.overdue - a.overdue || b.owing - a.owing);
  return { rows, totals: sumKeys(rows, ["total", "paid", "owing"]) };
}

async function lowStock({ tenantId }) {
  const items = await getCriticalStock(tenantId, REPORT_ROW_LIMIT.XLSX);
  return { rows: items.map((i) => ({ name: i.name, sku: i.sku, brand: i.category, units: i.stockCount })), totals: null };
}

async function slowStock({ tenantId }) {
  const items = await getSlowStock(tenantId);
  const rows = items.map((i) => ({ name: i.title, sku: i.sku, units: i.units, value: i.valueCents, last_sold: i.lastSoldAt }));
  return { rows, totals: sumKeys(rows, ["units", "value"]) };
}

// `current` reports describe right now, whatever range is picked.
const REPORTS = {
  [REPORT.SALES_BY_DAY]: {
    title: "Sales by day",
    description: "Every day in the period: orders, discounts, freight, GST, revenue and gross profit.",
    columns: [
      col("date", "Date", DATE),
      col("orders", "Orders", NUMBER),
      col("items", "Items", NUMBER),
      col("discounts", "Discounts", MONEY),
      col("shipping", "Shipping", MONEY),
      col("gst", "GST", MONEY),
      col("revenue", "Revenue", MONEY),
      col("profit", "Gross profit", MONEY),
    ],
    build: salesByDay,
  },
  [REPORT.SALES_BY_PERSON]: {
    title: "Sales by salesperson",
    description: "Who made each in-store sale. Online orders have no salesperson.",
    columns: groupColumns("Salesperson"),
    build: salesByPerson,
  },
  [REPORT.SALES_BY_CHANNEL]: {
    title: "Sales by channel",
    description: "In-store, storefront and eBay side by side.",
    columns: groupColumns("Channel"),
    build: salesByChannel,
  },
  [REPORT.TOP_PRODUCTS]: {
    title: "Best sellers",
    description: "Parts sold, after discounts and before freight. Profit needs a cost price on the product.",
    columns: [
      col("name", "Product"),
      col("sku", "SKU"),
      col("units", "Units", NUMBER),
      col("revenue", "Revenue", MONEY),
      col("share", "Share", PERCENT),
      col("cost", "Cost", MONEY),
      col("profit", "Profit", MONEY),
      col("margin", "Margin", PERCENT),
    ],
    build: topProducts,
  },
  [REPORT.SALES_BY_CATEGORY]: {
    title: "Sales by category",
    description: "Parts sold by category, after discounts and before freight.",
    columns: [col("name", "Category"), col("units", "Units", NUMBER), col("revenue", "Revenue", MONEY), col("share", "Share", PERCENT)],
    build: salesByCategory,
  },
  [REPORT.TOP_CUSTOMERS]: {
    title: "Top customers",
    description: "Who spent the most in the period.",
    columns: [
      col("name", "Customer"),
      col("company", "Business"),
      col("email", "Email"),
      col("orders", "Orders", NUMBER),
      col("revenue", "Spent", MONEY),
      col("average", "Avg order", MONEY),
      col("last_order", "Last order", DATE),
    ],
    build: topCustomers,
  },
  [REPORT.ORDERS]: {
    title: "Order list",
    description: "Every order in the period, newest first.",
    columns: [
      col("number", "Order"),
      col("date", "Date", DATE),
      col("customer", "Customer"),
      col("channel", "Channel"),
      col("person", "Salesperson"),
      col("items", "Items", NUMBER),
      col("payment", "Payment"),
      col("fulfilment", "Fulfilment"),
      col("total", "Total", MONEY),
    ],
    build: orderList,
  },
  [REPORT.PAYMENTS]: {
    title: "Payments received",
    description: "Money collected in the period, by payment method.",
    columns: [
      col("method", "Method"),
      col("count", "Payments", NUMBER),
      col("collected", "Collected", MONEY),
      col("refunded", "Refunded", MONEY),
      col("net", "Net", MONEY),
    ],
    build: paymentsByMethod,
  },
  [REPORT.REFUNDS]: {
    title: "Refunds",
    description: "Refunds completed in the period.",
    columns: [
      col("number", "Credit note"),
      col("date", "Date", DATE),
      col("order", "Order"),
      col("customer", "Customer"),
      col("reason", "Reason"),
      col("amount", "Amount", MONEY),
    ],
    build: refundList,
  },
  [REPORT.UNPAID_INVOICES]: {
    title: "Money owed",
    description: "Invoices still owing right now, longest overdue first.",
    current: true,
    columns: [
      col("invoice", "Invoice"),
      col("customer", "Customer"),
      col("date", "Ordered", DATE),
      col("due", "Due", DATE),
      col("overdue", "Days overdue", NUMBER),
      col("total", "Total", MONEY),
      col("paid", "Paid", MONEY),
      col("owing", "Owing", MONEY),
    ],
    build: unpaidInvoices,
  },
  [REPORT.LOW_STOCK]: {
    title: "Low and out of stock",
    description: "Items at or below your low-stock threshold right now.",
    current: true,
    columns: [col("name", "Product"), col("sku", "SKU"), col("brand", "Brand"), col("units", "In stock", NUMBER)],
    build: lowStock,
  },
  [REPORT.SLOW_STOCK]: {
    title: "Slow-moving stock",
    description: `In stock now with no sale in ${SLOW_STOCK_DAYS} days, most money tied up first.`,
    current: true,
    columns: [
      col("name", "Product"),
      col("sku", "SKU"),
      col("units", "In stock", NUMBER),
      col("value", "Retail value", MONEY),
      col("last_sold", "Last sold", DATE),
    ],
    build: slowStock,
  },
};

/** One report as a table; totals cover rows past `limit` too. */
async function buildReport(key, ctx, limit = REPORT_ROW_LIMIT.SCREEN) {
  const { title, description, columns, current = false, build } = REPORTS[key];
  const { rows, totals } = await build(ctx);
  return { key, title, description, current, columns, rows: rows.slice(0, limit), totals: rows.length ? totals : null, total_rows: rows.length };
}

/** The headline figures, from the orders this context already loaded. */
async function buildSummary(ctx) {
  return sales.getSummary(ctx.tenantId, ctx.params, await ctx.sales());
}

async function getReport(tenantId, key, params) {
  const ctx = createReportContext(tenantId, params);
  const { from, to } = ctx.range;
  return { range: { from, to }, ...(await buildReport(key, ctx)) };
}

module.exports = { createReportContext, buildReport, buildSummary, getReport };
