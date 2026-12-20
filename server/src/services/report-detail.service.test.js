// services/report-detail.service.test.js
// Every report agrees on the same sales, in Sydney days. Needs Mongo.

const test = require("node:test");
const { before, after } = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const mongoose = require("mongoose");
const ExcelJS = require("exceljs");
const config = require("../config");
require("../models");
const Order = require("../models/Order");
const User = require("../models/User");
const Product = require("../models/Product");
const Inventory = require("../models/Inventory");
const Location = require("../models/Location");
const { fixtureId } = require("../testUtils/fixtureTenants");
const { REPORT, REPORT_FORMAT } = require("../constants/report.constants");
const { createReportContext, buildReport, buildSummary } = require("./report-detail.service");
const { exportReports } = require("./report-export.service");
const { getInsights, INSIGHT_WIDGETS } = require("./dashboard-insights.service");
const { saveLayout, getLayout, resetLayout } = require("./dashboard-layout.service");
const { getOrderVolumeTrend } = require("./dashboard.service");

before(() => mongoose.connect(config.mongoUri));
after(() => mongoose.disconnect());

const RANGE = { from: "2026-03-02", to: "2026-03-08" };

const makeUser = (tenant_id, first_name, last_name) =>
  User.create({ tenant_id, first_name, last_name, email: `${crypto.randomUUID()}@example.com`, password: "Correct-Horse-42" });

const makeProduct = (tenant_id, title, extra = {}) =>
  Product.create({ tenant_id, title, slug: crypto.randomUUID(), sku: crypto.randomUUID().slice(0, 8), price: 100, status: "active", ...extra });

// created_at is immutable through Mongoose, so backdate with the driver.
async function makeOrder(tenant_id, created_at, { product, total = 10_000, quantity = 1, ...extra } = {}) {
  const id = crypto.randomUUID();
  const order = await Order.create({
    tenant_id,
    order_number: id,
    invoice_number: id,
    items: [{ product: product?._id, is_custom: !product, name: product?.title ?? "Custom", unit_price: total / quantity, quantity }],
    customer: { name: "Pat Buyer", email: `${tenant_id}@example.com` },
    delivery_method: "pickup",
    subtotal: total,
    tax_amount: Math.round(total / 11),
    total,
    status: "paid",
    payment_status: "paid",
    channel: "manual",
    guest_access_token: id,
    ...extra,
  });
  await Order.collection.updateOne({ _id: order._id }, { $set: { created_at: new Date(created_at) } });
  return order;
}

test("sales by salesperson: names, shares, change, and who has none", async () => {
  const tenant = fixtureId();
  const [amy, ben] = await Promise.all([makeUser(tenant, "Amy", "Lee"), makeUser(tenant, "Ben", "Ray")]);
  await makeOrder(tenant, "2026-03-03T02:00:00Z", { total: 30_000, sales_person_id: amy._id });
  await makeOrder(tenant, "2026-03-04T02:00:00Z", { total: 10_000, sales_person_id: amy._id });
  await makeOrder(tenant, "2026-03-04T02:00:00Z", { total: 5_000, sales_person_id: ben._id });
  await makeOrder(tenant, "2026-03-05T02:00:00Z", { total: 5_000 });
  await makeOrder(tenant, "2026-03-05T02:00:00Z", { total: 50_000, channel: "storefront" });
  // The week before, so Amy doubled.
  await makeOrder(tenant, "2026-02-25T02:00:00Z", { total: 20_000, sales_person_id: amy._id });
  // Someone who left still keeps their sales.
  await User.updateOne({ _id: ben._id }, { $set: { deleted_at: new Date() } });

  const { rows, totals } = await buildReport(REPORT.SALES_BY_PERSON, createReportContext(tenant, RANGE));
  assert.deepEqual(
    rows.map((r) => [r.name, r.orders, r.revenue]).sort((a, b) => a[0].localeCompare(b[0])),
    [["Amy Lee", 2, 40_000], ["Ben Ray", 1, 5_000], ["Not recorded", 1, 5_000], ["Online (no salesperson)", 1, 50_000]],
  );
  const row = rows.find((r) => r.name === "Amy Lee");
  assert.equal(row.share, 40);
  assert.equal(row.change, 100);
  assert.equal(row.average, 20_000);
  assert.equal(totals.revenue, 100_000);
});

test("days start at Sydney midnight, and every report adds up the same", async () => {
  const tenant = fixtureId();
  // 8am Monday in Sydney is still Sunday in UTC.
  await makeOrder(tenant, "2026-03-01T21:00:00Z", { total: 7_000 });
  // 11:30pm Sunday in Sydney, the last moment of the range.
  await makeOrder(tenant, "2026-03-08T12:30:00Z", { total: 3_000 });
  // 12:30am the Monday after: outside.
  await makeOrder(tenant, "2026-03-08T13:30:00Z", { total: 99_000 });
  await makeOrder(tenant, "2026-03-04T02:00:00Z", { total: 88_000, status: "cancelled", fulfillment_status: "cancelled" });

  const ctx = createReportContext(tenant, RANGE);
  const days = await buildReport(REPORT.SALES_BY_DAY, ctx);
  assert.equal(days.rows.length, 7);
  assert.deepEqual([days.rows[0].date, days.rows[0].revenue], ["2026-03-02", 7_000]);
  assert.deepEqual([days.rows[6].date, days.rows[6].revenue], ["2026-03-08", 3_000]);

  const summary = await buildSummary(ctx);
  const trend = await getOrderVolumeTrend(tenant, RANGE);
  assert.equal(summary.revenueCents, 10_000);
  assert.equal(trend.points.reduce((sum, p) => sum + p.revenueCents, 0), 10_000);
  for (const key of [REPORT.SALES_BY_PERSON, REPORT.SALES_BY_CHANNEL, REPORT.TOP_CUSTOMERS]) {
    assert.equal((await buildReport(key, ctx)).totals.revenue, 10_000, key);
  }
  assert.equal((await buildReport(REPORT.ORDERS, ctx)).totals.total, 10_000);
});

test("a product with no cost price shows unknown profit, not pure profit", async () => {
  const tenant = fixtureId();
  const [known, unknown] = await Promise.all([makeProduct(tenant, "Known", { cost_price: 40 }), makeProduct(tenant, "Unknown")]);
  await makeOrder(tenant, "2026-03-03T02:00:00Z", { product: known, total: 20_000, quantity: 2 });
  await makeOrder(tenant, "2026-03-03T02:00:00Z", { product: unknown, total: 5_000 });
  const { rows, totals } = await buildReport(REPORT.TOP_PRODUCTS, createReportContext(tenant, RANGE));
  assert.deepEqual([rows[0].name, rows[0].units, rows[0].profit, rows[0].margin], ["Known", 2, 12_000, 60]);
  assert.deepEqual([rows[1].name, rows[1].profit, rows[1].margin], ["Unknown", null, null]);
  assert.equal(totals.profit, 12_000);
});

test("a loss that grew is never shown as growth", async () => {
  const tenant = fixtureId();
  const product = await makeProduct(tenant, "Dear", { cost_price: 200 });
  await makeOrder(tenant, "2026-02-25T02:00:00Z", { product, total: 10_000 });
  await makeOrder(tenant, "2026-03-03T02:00:00Z", { product, total: 10_000, quantity: 5 });
  const { grossProfitCents, grossProfitChangePct } = await buildSummary(createReportContext(tenant, RANGE));
  assert.deepEqual([grossProfitCents, grossProfitChangePct], [-90_000, null]);
});

test("totals cover rows past the limit", async () => {
  const tenant = fixtureId();
  for (let i = 0; i < 4; i += 1) await makeOrder(tenant, "2026-03-03T02:00:00Z", { total: 1_000 });
  const report = await buildReport(REPORT.ORDERS, createReportContext(tenant, RANGE), 2);
  assert.deepEqual([report.rows.length, report.total_rows, report.totals.total], [2, 4, 4_000]);
});

test("slow stock skips what sold lately, what's new and what's gone", async () => {
  const tenant = fixtureId();
  const location = await Location.create({ tenant_id: tenant, name: `Loc ${crypto.randomUUID()}` });
  const [dusty, seller, fresh, empty] = await Promise.all(["Dusty", "Seller", "Fresh", "Empty"].map((t) => makeProduct(tenant, t)));
  for (const [product, stock_count] of [[dusty, 3], [seller, 3], [fresh, 3], [empty, 0]]) {
    await Inventory.create({ tenant_id: tenant, product: product._id, variant: null, location: location._id, stock_count });
  }
  const old = new Date(Date.now() - 200 * 86_400_000);
  await Product.collection.updateMany({ _id: { $in: [dusty._id, seller._id, empty._id] } }, { $set: { created_at: old } });
  await makeOrder(tenant, new Date(Date.now() - 86_400_000), { product: seller });
  await makeOrder(tenant, new Date(Date.now() - 150 * 86_400_000), { product: dusty });
  const { rows } = await buildReport(REPORT.SLOW_STOCK, createReportContext(tenant));
  assert.deepEqual(rows.map((r) => [r.name, r.units, r.value]), [["Dusty", 3, 30_000]]);
  assert.ok(rows[0].last_sold);
});

test("money owed counts only what is still unpaid", async () => {
  const tenant = fixtureId();
  const unpaid = { status: "pending_payment", payment_status: "pending_payment" };
  await makeOrder(tenant, "2026-03-03T02:00:00Z", { total: 8_000, ...unpaid, due_date: new Date(Date.now() - 5 * 86_400_000) });
  await makeOrder(tenant, "2026-03-03T02:00:00Z", { total: 2_000 });
  // An unpaid website checkout is not a debt.
  await makeOrder(tenant, "2026-03-03T02:00:00Z", { total: 9_000, ...unpaid, channel: "storefront" });
  const { rows, totals } = await buildReport(REPORT.UNPAID_INVOICES, createReportContext(tenant));
  assert.deepEqual([rows.length, rows[0].overdue, totals.owing], [1, 5, 8_000]);
});

test("no report shows another organisation's data", async () => {
  const [mine, theirs] = [fixtureId(), fixtureId()];
  await makeOrder(theirs, "2026-03-03T02:00:00Z", { total: 10_000 });
  const ctx = createReportContext(mine, RANGE);
  for (const key of Object.values(REPORT)) {
    const { rows, totals } = await buildReport(key, ctx);
    if (key !== REPORT.SALES_BY_DAY) assert.equal(rows.length, 0, key);
    else assert.equal(totals.revenue, 0);
  }
});

test("exports open: a PDF, and an Excel file with real numbers", async () => {
  const tenant = fixtureId();
  await makeOrder(tenant, "2026-03-03T02:00:00Z", { total: 12_345 });
  const all = { ...RANGE, reports: Object.values(REPORT) };
  const pdf = await exportReports(tenant, { ...all, format: REPORT_FORMAT.PDF });
  assert.equal(pdf.buffer.subarray(0, 5).toString(), "%PDF-");
  // One page number per page, never a blank page to hold it.
  assert.ok((pdf.buffer.toString("latin1").match(/\/Type \/Page\b/g) ?? []).length <= 6);
  assert.equal(pdf.filename, "business-report-2026-03-02-to-2026-03-08.pdf");

  const xlsx = await exportReports(tenant, { ...all, format: REPORT_FORMAT.XLSX });
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(xlsx.buffer);
  assert.equal(workbook.worksheets.length, all.reports.length + 1);
  const orders = workbook.getWorksheet("Order list");
  assert.equal(orders.getRow(2).getCell(9).value, 123.45);
  assert.equal(orders.getRow(2).getCell(2).value.toISOString().slice(0, 10), "2026-03-03");
});

test("insights send only the widgets asked for", async () => {
  const tenant = fixtureId();
  await makeOrder(tenant, new Date(), { total: 4_000 });
  const some = await getInsights(tenant, new Set(["sales_today", "revenue"]), { days: 7 });
  assert.deepEqual(Object.keys(some), ["sales_today"]);
  assert.deepEqual(some.sales_today, { revenue_cents: 4_000, orders: 1, yesterday_cents: 0 });
  const all = await getInsights(tenant, new Set(INSIGHT_WIDGETS), { days: 7 });
  assert.equal(all.top_customers.items[0].amount_cents, 4_000);
  assert.equal(all.top_customers.items[0].share_pct, 100);
});

test("a layout belongs to one person in one organisation", async () => {
  const [tenant, other, me, you] = [fixtureId(), fixtureId(), fixtureId(), fixtureId()];
  const layout = { widgets: [{ key: "refunds", size: "third" }], hidden: ["revenue"] };
  assert.equal(await getLayout(tenant, me), null);
  assert.deepEqual(await saveLayout(tenant, me, layout), layout);
  assert.deepEqual(await getLayout(tenant, me), layout);
  assert.equal(await getLayout(tenant, you), null);
  assert.equal(await getLayout(other, me), null);
  await resetLayout(tenant, me);
  assert.equal(await getLayout(tenant, me), null);
});
