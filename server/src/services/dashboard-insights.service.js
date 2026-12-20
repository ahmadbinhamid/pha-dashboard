// services/dashboard-insights.service.js
// Figures for the range-based home widgets; only the asked-for ones load.

const Customer = require("../models/Customer");
const { DASHBOARD_WIDGET: WIDGET, WIDGET_LIST_ROWS } = require("../constants/dashboard.constants");
const { REPORT } = require("../constants/report.constants");
const { dayKey, shiftDay } = require("../utils/businessDays");
const { createReportContext, buildReport, buildSummary } = require("./report-detail.service");
const { pctChange } = require("./reports.service");

async function salesToday({ tenantId }) {
  const today = dayKey(new Date());
  const ctx = createReportContext(tenantId, { from: shiftDay(today, -1), to: today });
  const { rows } = await buildReport(REPORT.SALES_BY_DAY, ctx);
  const [yesterday, now] = rows;
  return { revenue_cents: now.revenue, orders: now.orders, yesterday_cents: yesterday.revenue };
}

async function averageOrder(ctx) {
  const { avgOrderValueCents, avgOrderValueChangePct } = await buildSummary(ctx);
  return { value_cents: avgOrderValueCents, change_pct: avgOrderValueChangePct };
}

async function grossProfit(ctx) {
  const { grossProfitCents, grossProfitChangePct } = await buildSummary(ctx);
  return { value_cents: grossProfitCents, change_pct: grossProfitChangePct };
}

async function unpaidInvoices(ctx) {
  const { rows, totals } = await buildReport(REPORT.UNPAID_INVOICES, ctx, Infinity);
  return { owing_cents: totals?.owing ?? 0, invoices: rows.length, overdue: rows.filter((r) => r.overdue > 0).length };
}

async function refunds(ctx) {
  const { totals, total_rows } = await buildReport(REPORT.REFUNDS, ctx, 0);
  return { amount_cents: totals?.amount ?? 0, count: total_rows };
}

async function newCustomers({ tenantId, range }) {
  const countBetween = (from, to) => Customer.countDocuments({ tenant_id: tenantId, created_at: { $gte: from, $lt: to } });
  const [count, previous] = await Promise.all([countBetween(range.since, range.until), countBetween(range.previousSince, range.since)]);
  return { count, change_pct: pctChange(count, previous) };
}

// Top rows of a report, in the one shape the ranked list card draws.
const rankedList =
  (report, { amount, caption, share = "share" }) =>
  async (ctx) => {
    const { rows, totals, total_rows } = await buildReport(report, ctx, WIDGET_LIST_ROWS);
    const total = totals?.[amount] ?? 0;
    return {
      total_rows,
      items: rows.map((r) => ({
        label: r.name,
        caption: caption(r),
        amount_cents: r[amount],
        share_pct: r[share] ?? (total > 0 ? (r[amount] / total) * 100 : 0),
      })),
    };
  };

const count = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
const orderCaption = (r) => count(r.orders, "order");
const unitCaption = (r) => [r.sku, count(r.units, "unit")].filter(Boolean).join(" · ");

const LOADERS = {
  [WIDGET.SALES_TODAY]: salesToday,
  [WIDGET.AVG_ORDER_VALUE]: averageOrder,
  [WIDGET.GROSS_PROFIT]: grossProfit,
  [WIDGET.UNPAID_INVOICES]: unpaidInvoices,
  [WIDGET.REFUNDS]: refunds,
  [WIDGET.NEW_CUSTOMERS]: newCustomers,
  [WIDGET.SALES_BY_PERSON]: rankedList(REPORT.SALES_BY_PERSON, { amount: "revenue", caption: orderCaption }),
  [WIDGET.SALES_BY_CHANNEL]: rankedList(REPORT.SALES_BY_CHANNEL, { amount: "revenue", caption: orderCaption }),
  [WIDGET.SALES_BY_CATEGORY]: rankedList(REPORT.SALES_BY_CATEGORY, { amount: "revenue", caption: unitCaption }),
  [WIDGET.TOP_PRODUCTS]: rankedList(REPORT.TOP_PRODUCTS, { amount: "revenue", caption: unitCaption }),
  [WIDGET.TOP_CUSTOMERS]: rankedList(REPORT.TOP_CUSTOMERS, { amount: "revenue", caption: orderCaption }),
  [WIDGET.SLOW_STOCK]: rankedList(REPORT.SLOW_STOCK, { amount: "value", caption: unitCaption }),
};

const INSIGHT_WIDGETS = Object.keys(LOADERS);

/** Widget key to its figures, for the `widgets` this role may see. */
async function getInsights(tenantId, widgets, params) {
  const ctx = createReportContext(tenantId, params);
  const keys = INSIGHT_WIDGETS.filter((key) => widgets.has(key));
  const figures = await Promise.all(keys.map((key) => LOADERS[key](ctx)));
  return Object.fromEntries(keys.map((key, i) => [key, figures[i]]));
}

module.exports = { getInsights, INSIGHT_WIDGETS };
