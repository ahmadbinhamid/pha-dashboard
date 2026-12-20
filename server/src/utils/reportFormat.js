// utils/reportFormat.js
// How a report value reads in the PDF and the email.

const { COLUMN_TYPE } = require("../constants/report.constants");
const { DIGEST_TIMEZONE } = require("../constants/inventory.constants");
const { startOfDay } = require("./businessDays");

const money = new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD" });
const number = new Intl.NumberFormat("en-AU");
const day = new Intl.DateTimeFormat("en-AU", { timeZone: DIGEST_TIMEZONE, day: "numeric", month: "short", year: "numeric" });

const isDayKey = (value) => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);

/** A Date from either an instant or a "YYYY-MM-DD" Sydney day. */
const toDate = (value) => (isDayKey(value) ? startOfDay(value) : new Date(value));

const formatMoney = (cents) => money.format(cents / 100);
const formatDay = (value) => day.format(toDate(value));
const formatPeriod = ({ from, to }) => (from === to ? formatDay(from) : `${formatDay(from)} – ${formatDay(to)}`);

const FORMATTERS = {
  [COLUMN_TYPE.MONEY]: formatMoney,
  [COLUMN_TYPE.NUMBER]: (value) => number.format(value),
  [COLUMN_TYPE.PERCENT]: (value) => `${value.toFixed(1)}%`,
  [COLUMN_TYPE.DATE]: formatDay,
  [COLUMN_TYPE.TEXT]: String,
};

const formatValue = (value, type) => (value === null || value === undefined || value === "" ? "—" : FORMATTERS[type](value));

const isNumeric = (type) => [COLUMN_TYPE.MONEY, COLUMN_TYPE.NUMBER, COLUMN_TYPE.PERCENT].includes(type);

/** The summary's headline figures, in the order every export lists them. */
function headlineFigures(summary) {
  return [
    { label: "Revenue", type: COLUMN_TYPE.MONEY, value: summary.revenueCents, change: summary.revenueChangePct },
    { label: "Orders", type: COLUMN_TYPE.NUMBER, value: summary.orders, change: summary.ordersChangePct },
    { label: "Items sold", type: COLUMN_TYPE.NUMBER, value: summary.itemsSold, change: summary.itemsSoldChangePct },
    { label: "Average order", type: COLUMN_TYPE.MONEY, value: summary.avgOrderValueCents, change: summary.avgOrderValueChangePct },
    { label: "Gross profit", type: COLUMN_TYPE.MONEY, value: summary.grossProfitCents, change: summary.grossProfitChangePct },
  ];
}

const formatChange = (pct) => (pct === null ? "No comparison" : `${pct >= 0 ? "+" : ""}${pct.toFixed(1)}% vs previous`);

module.exports = { formatValue, formatMoney, formatPeriod, formatChange, headlineFigures, isNumeric, toDate };
