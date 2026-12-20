// config/permissionUpgrades.js
// Carries stored roles and modules over when one permission becomes several.

// Raise with every new entry below; documents on it are never touched again.
const PERMISSIONS_VERSION = 1;

/** Holders of each key are also given the listed permissions. */
const PERMISSION_GRANTS = Object.freeze({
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
});

/** Dropped from the catalogue; a role still holding one couldn't be saved. */
const RETIRED_PERMISSIONS = Object.freeze(["campaigns.export"]);

/** A module unlocking each key also unlocks the groups split out of it. */
const MODULE_GROUP_GRANTS = Object.freeze({
  customers: ["businesses"],
  discounts: ["one_time_discounts"],
  campaigns: ["automations", "follow_ups", "feedback", "contacts"],
});

module.exports = { PERMISSIONS_VERSION, PERMISSION_GRANTS, RETIRED_PERMISSIONS, MODULE_GROUP_GRANTS };
