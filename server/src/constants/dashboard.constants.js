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
});

// The Reports page shows these same figures, so reports.view covers them.
const REPORTS_WIDGETS = Object.freeze([
  DASHBOARD_WIDGET.INVENTORY_VALUE,
  DASHBOARD_WIDGET.LOW_STOCK,
  DASHBOARD_WIDGET.REVENUE,
  DASHBOARD_WIDGET.ORDER_VOLUME,
]);

module.exports = { DASHBOARD_WIDGET, REPORTS_WIDGETS };
