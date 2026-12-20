// config/permissionUpgrades.js
// Carries stored roles and modules over when one permission becomes several.

/** Holders of each key get the listed permissions, once per version. */
const PERMISSION_GRANTS = Object.freeze({
  1: {
    "dashboard.view": [
      "dashboard.inventory_value",
      "dashboard.low_stock",
      "dashboard.pending_orders",
      "dashboard.sync_stability",
      "dashboard.revenue",
      "dashboard.order_volume",
      "dashboard.channels",
      "dashboard.activity",
      "dashboard.critical_stock",
    ],
    "customers.view": ["businesses.view"],
    "customers.create": ["businesses.create"],
    "customers.update": ["businesses.update"],
    "customers.delete": ["businesses.delete"],
    "discounts.view": ["one_time_discounts.view"],
    "discounts.create": ["one_time_discounts.create", "one_time_discounts.send"],
    "discounts.update": ["one_time_discounts.update"],
    "campaigns.view": ["automations.view", "follow_ups.view", "feedback.view", "contacts.view"],
    "campaigns.create": ["follow_ups.create", "contacts.create"],
    "campaigns.update": ["automations.update", "follow_ups.update", "contacts.update"],
    "campaigns.delete": ["follow_ups.delete", "contacts.delete"],
    "campaigns.send": ["automations.send", "follow_ups.send"],
    "campaigns.export": ["contacts.export"],
    "messages.reply": ["messages.share_stock"],
  },
  // New widgets go to roles that could already see the same kind of figure.
  2: {
    "dashboard.revenue": [
      "dashboard.sales_today",
      "dashboard.avg_order_value",
      "dashboard.unpaid_invoices",
      "dashboard.refunds",
      "dashboard.sales_by_person",
      "dashboard.top_products",
      "dashboard.top_customers",
      "dashboard.sales_by_channel",
      "dashboard.sales_by_category",
    ],
    "reports.view": ["dashboard.gross_profit"],
    "customers.view": ["dashboard.new_customers"],
    "dashboard.inventory_value": ["dashboard.slow_stock"],
    "reports.export": ["reports.schedule"],
  },
});

/** Dropped from the catalogue; a role still holding one couldn't be saved. */
const RETIRED_PERMISSIONS = Object.freeze(["campaigns.export"]);

/** A module unlocking each key also unlocks the groups split out of it. */
const MODULE_GROUP_GRANTS = Object.freeze({
  1: {
    customers: ["businesses"],
    discounts: ["one_time_discounts"],
    campaigns: ["automations", "follow_ups", "feedback", "contacts"],
  },
});

// Documents already on the newest version are never touched again.
const PERMISSIONS_VERSION = Math.max(...Object.keys(PERMISSION_GRANTS).map(Number));

module.exports = { PERMISSIONS_VERSION, PERMISSION_GRANTS, RETIRED_PERMISSIONS, MODULE_GROUP_GRANTS };
