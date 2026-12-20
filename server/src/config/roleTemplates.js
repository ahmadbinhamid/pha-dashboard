// config/roleTemplates.js
// Predefined dealer roles; seeded as editable roles, never system ones.

const { PERMISSION_GROUPS, ALL_PERMISSIONS } = require("./permissions");

/** e.g. pick({ orders: ["view", "create"], reports: "*" }), validated. */
function pick(spec) {
  return Object.entries(spec).flatMap(([groupKey, actions]) => {
    const group = PERMISSION_GROUPS.find((g) => g.key === groupKey);
    if (!group) throw new Error(`roleTemplates: unknown permission group ${groupKey}`);
    const keys = actions === "*" ? Object.keys(group.actions) : actions;
    return keys.map((action) => {
      if (!group.actions[action]) throw new Error(`roleTemplates: unknown action ${groupKey}.${action}`);
      return `${groupKey}.${action}`;
    });
  });
}

// Sales staff see sales, never what the store makes on them.
const SALES_DASHBOARD = Object.keys(PERMISSION_GROUPS.find((g) => g.key === "dashboard").actions).filter((a) => a !== "gross_profit");

const MANAGER_EXCLUDED = new Set(["roles.create", "roles.update", "roles.delete", "users.delete", "integrations.update"]);

const ROLE_TEMPLATES = Object.freeze([
  {
    key: "manager",
    name: "Manager",
    description: "Runs the store day to day; can't change roles, integrations or remove people.",
    permissions: ALL_PERMISSIONS.filter((p) => !MANAGER_EXCLUDED.has(p)),
  },
  {
    key: "salesperson",
    name: "Salesperson",
    description: "Serves customers, takes orders and payments.",
    permissions: pick({
      dashboard: SALES_DASHBOARD,
      products: ["view"],
      categories: ["view"],
      inventory: ["view"],
      customers: ["view", "create", "update"],
      businesses: ["view", "create", "update"],
      orders: ["view", "create", "update"],
      payments: ["view", "create"],
      messages: ["view", "reply", "share_stock"],
    }),
  },
  {
    key: "inventory_manager",
    name: "Inventory Manager",
    description: "Owns the catalogue, stock levels, locations and shelf tags.",
    permissions: pick({
      dashboard: "*",
      products: "*",
      categories: "*",
      inventory: "*",
      tags: "*",
      locations: "*",
      listings: ["view"],
      reports: ["view"],
    }),
  },
  {
    key: "warehouse_staff",
    name: "Warehouse Staff",
    description: "Picks orders, adjusts stock and prints tags.",
    permissions: pick({
      products: ["view"],
      inventory: ["view", "update"],
      tags: ["view", "print"],
      orders: ["view"],
      locations: ["view"],
    }),
  },
  {
    key: "accounts",
    name: "Accounts",
    description: "Payments, refunds, exports and financial reporting.",
    permissions: pick({
      dashboard: "*",
      customers: ["view"],
      businesses: ["view"],
      orders: ["view", "refund", "export"],
      payments: "*",
      reports: "*",
    }),
  },
]);

module.exports = { ROLE_TEMPLATES };
