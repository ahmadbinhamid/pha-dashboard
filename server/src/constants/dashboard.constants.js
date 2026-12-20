// constants/dashboard.constants.js
// Home page widgets; each key is also its `dashboard.<key>` permission.

const DASHBOARD_WIDGET = Object.freeze({
  INVENTORY_VALUE: "inventory_value",
  LOW_STOCK: "low_stock",
  PENDING_ORDERS: "pending_orders",
  SYNC_STABILITY: "sync_stability",
  REVENUE: "revenue",
  ORDER_VOLUME: "order_volume",
  CHANNELS: "channels",
  ACTIVITY: "activity",
  CRITICAL_STOCK: "critical_stock",
  SALES_TODAY: "sales_today",
  AVG_ORDER_VALUE: "avg_order_value",
  GROSS_PROFIT: "gross_profit",
  UNPAID_INVOICES: "unpaid_invoices",
  REFUNDS: "refunds",
  NEW_CUSTOMERS: "new_customers",
  SALES_BY_PERSON: "sales_by_person",
  TOP_PRODUCTS: "top_products",
  TOP_CUSTOMERS: "top_customers",
  SALES_BY_CHANNEL: "sales_by_channel",
  SALES_BY_CATEGORY: "sales_by_category",
  SLOW_STOCK: "slow_stock",
});

// The Reports page shows these same figures, so reports.view covers them.
const REPORTS_WIDGETS = Object.freeze([
  DASHBOARD_WIDGET.INVENTORY_VALUE,
  DASHBOARD_WIDGET.LOW_STOCK,
  DASHBOARD_WIDGET.REVENUE,
  DASHBOARD_WIDGET.ORDER_VOLUME,
]);

// Share of a row on wide screens: 3, 4, 6, 8 or 12 of 12 columns.
const WIDGET_SIZE = Object.freeze({ QUARTER: "quarter", THIRD: "third", HALF: "half", WIDE: "wide", FULL: "full" });

// Rows in a ranked list widget.
const WIDGET_LIST_ROWS = 6;

module.exports = { DASHBOARD_WIDGET, REPORTS_WIDGETS, WIDGET_SIZE, WIDGET_LIST_ROWS };
