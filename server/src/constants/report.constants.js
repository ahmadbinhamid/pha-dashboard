// constants/report.constants.js
// Detailed reports, their exports and the emailed schedules.

const REPORT = Object.freeze({
  SALES_BY_DAY: "sales_by_day",
  SALES_BY_PERSON: "sales_by_person",
  SALES_BY_CHANNEL: "sales_by_channel",
  TOP_PRODUCTS: "top_products",
  SALES_BY_CATEGORY: "sales_by_category",
  TOP_CUSTOMERS: "top_customers",
  ORDERS: "orders",
  PAYMENTS: "payments",
  REFUNDS: "refunds",
  UNPAID_INVOICES: "unpaid_invoices",
  LOW_STOCK: "low_stock",
  SLOW_STOCK: "slow_stock",
});

// How a column's values are stored and shown; money is integer cents.
const COLUMN_TYPE = Object.freeze({ TEXT: "text", DATE: "date", NUMBER: "number", MONEY: "money", PERCENT: "percent" });

const REPORT_FORMAT = Object.freeze({ PDF: "pdf", XLSX: "xlsx" });

// Rows per report; totals always cover every row.
const REPORT_ROW_LIMIT = Object.freeze({ SCREEN: 200, PDF: 300, XLSX: 10_000, EMAIL: 5 });

// No sale in this many days, and at least this long in the catalogue.
const SLOW_STOCK_DAYS = 90;

const REPORT_SCHEDULE_LIMIT = 20;
const REPORT_RECIPIENTS_MAX = 10;
const REPORT_SCHEDULE_NAME_MAX = 80;

const REPORT_RUN_STATUS = Object.freeze({ SENT: "sent", FAILED: "failed" });
// A failed run retries on these gaps, then waits for its next slot.
const REPORT_MAX_ATTEMPTS = 3;
const REPORT_RETRY_MINUTES = 15;

module.exports = {
  REPORT,
  COLUMN_TYPE,
  REPORT_FORMAT,
  REPORT_ROW_LIMIT,
  SLOW_STOCK_DAYS,
  REPORT_SCHEDULE_LIMIT,
  REPORT_RECIPIENTS_MAX,
  REPORT_SCHEDULE_NAME_MAX,
  REPORT_RUN_STATUS,
  REPORT_MAX_ATTEMPTS,
  REPORT_RETRY_MINUTES,
};
