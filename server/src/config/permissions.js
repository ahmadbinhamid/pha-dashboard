// config/permissions.js
// Every grantable `group.action`, roles validate against it, the UI reads it.

const PERMISSION_GROUPS = [
  {
    key: "dashboard",
    label: "Dashboard",
    description: "The landing page, then each widget on it. Widgets need \"View the dashboard\" ticked too.",
    actions: {
      view: "View the dashboard",
      inventory_value: "Widget: Total inventory value",
      low_stock: "Widget: Low stock items",
      pending_orders: "Widget: Pending orders",
      sync_stability: "Widget: Sync stability",
      revenue: "Widget: Revenue trends",
      order_volume: "Widget: Order volume (revenue needs Revenue trends)",
      channels: "Widget: Active channels",
      activity: "Widget: Recent activity",
      critical_stock: "Widget: Critical stock",
      sales_today: "Widget: Today's sales",
      avg_order_value: "Widget: Average order value",
      gross_profit: "Widget: Gross profit",
      unpaid_invoices: "Widget: Money owed",
      refunds: "Widget: Refunds",
      new_customers: "Widget: New customers",
      sales_by_person: "Widget: Sales by salesperson",
      top_products: "Widget: Best sellers",
      top_customers: "Widget: Top customers",
      sales_by_channel: "Widget: Sales by channel",
      sales_by_category: "Widget: Sales by category",
      slow_stock: "Widget: Slow-moving stock",
    },
  },
  {
    key: "products",
    label: "Products",
    description: "The parts catalogue, its pricing and its media.",
    actions: {
      view: "View products",
      create: "Add products",
      update: "Edit products and pricing",
      delete: "Delete products",
    },
  },
  {
    key: "categories",
    label: "Categories",
    description: "How the catalogue is organised.",
    actions: { view: "View categories", create: "Add categories", update: "Edit categories", delete: "Delete categories" },
  },
  {
    key: "inventory",
    label: "Inventory",
    description: "Stock on hand, adjustments and stock history.",
    actions: { view: "View stock levels", update: "Adjust stock", export: "Export inventory" },
  },
  {
    key: "tags",
    label: "Tags",
    description: "Printed shelf tags: the print queue, history and tag style.",
    actions: { view: "View the tag queue and history", print: "Print tags", update: "Manage the queue and tag style" },
  },
  {
    key: "orders",
    label: "Orders",
    description: "Sales across every channel, and what happens to them after the sale.",
    actions: {
      view: "View orders",
      create: "Create orders (incl. in-store sales)",
      update: "Edit orders and line pricing",
      delete: "Cancel orders",
      refund: "Issue refunds",
      export: "Export orders",
    },
  },
  {
    key: "payments",
    label: "Payments",
    description: "Payments taken, payment links and their reconciliation.",
    actions: { view: "View payments", create: "Take payments and issue links", refund: "Refund payments", export: "Export payments" },
  },
  {
    key: "customers",
    label: "Customers",
    description: "Customer records and their order history.",
    actions: { view: "View customers", create: "Add customers", update: "Edit customers", delete: "Delete customers" },
  },
  {
    key: "businesses",
    label: "Businesses",
    description: "Trade accounts and the details their customers share.",
    actions: { view: "View businesses", create: "Add businesses", update: "Edit businesses", delete: "Delete businesses" },
  },
  {
    key: "listings",
    label: "Listings",
    description: "What is published to eBay and Google Shopping.",
    actions: { view: "View listings", create: "Create listings", update: "Edit and push listings", delete: "End listings" },
  },
  {
    key: "reports",
    label: "Reports",
    description: "Revenue, profitability and stock-velocity reporting.",
    actions: { view: "View reports", export: "Export report data", schedule: "Schedule reports by email" },
  },
  {
    key: "locations",
    label: "Warehouses & Hubs",
    description: "The sites stock is counted against.",
    actions: { view: "View locations", create: "Add locations", update: "Edit locations", delete: "Remove locations" },
  },
  {
    key: "shipping",
    label: "Shipping",
    description: "Storefront shipping setup, including calculated (Transdirect) rates.",
    actions: { view: "View shipping settings", update: "Configure shipping" },
  },
  {
    key: "discounts",
    label: "Discounts",
    description: "Promo codes and automatic discounts for the online store.",
    actions: { view: "View discounts", create: "Create discounts", update: "Edit and pause discounts", delete: "Delete discounts" },
  },
  {
    key: "one_time_discounts",
    label: "One-Time Discounts",
    description: "Single-use codes generated for one customer.",
    actions: {
      view: "View one-time codes and their history",
      create: "Generate one-time codes",
      send: "Email codes to customers",
      update: "Disable codes",
    },
  },
  {
    key: "storefront",
    label: "Storefront",
    description: "The online store's hero slides, announcement strip and flash sales.",
    actions: { view: "View storefront content", update: "Edit storefront content and launch sales" },
  },
  {
    key: "seo",
    label: "SEO & Content",
    description: "Blog articles, custom pages, redirects and search settings for the website.",
    actions: {
      view: "View articles, pages and SEO settings",
      create: "Write articles and pages, add redirects",
      update: "Edit content, product SEO and site SEO settings",
      delete: "Delete articles, pages and redirects",
      publish: "Publish and unpublish articles and pages",
    },
  },
  {
    key: "campaigns",
    label: "Campaigns",
    description: "Email campaigns, newsletters and their templates.",
    actions: {
      view: "View campaigns",
      create: "Create campaigns and templates",
      update: "Edit campaigns and templates",
      delete: "Delete campaigns and templates",
      send: "Send, schedule and pause campaigns",
    },
  },
  {
    key: "automations",
    label: "Automations",
    description: "Abandoned cart, welcome and win-back emails.",
    actions: { view: "View automations", update: "Edit automations", send: "Turn automations on and off" },
  },
  {
    key: "follow_ups",
    label: "Follow-ups",
    description: "Emails sent after an order to ask how it went.",
    actions: {
      view: "View follow-ups",
      create: "Create follow-ups",
      update: "Edit follow-ups",
      delete: "Delete follow-ups",
      send: "Turn follow-ups on and off",
    },
  },
  {
    key: "feedback",
    label: "Feedback",
    description: "Ratings and comments customers leave from follow-up emails.",
    actions: { view: "View customer feedback" },
  },
  {
    key: "contacts",
    label: "Contacts",
    description: "Marketing contacts, their lists and imports.",
    actions: {
      view: "View contacts and lists",
      create: "Add and import contacts",
      update: "Edit contacts and manage lists",
      delete: "Delete contacts",
      export: "Export contacts",
    },
  },
  {
    key: "messages",
    label: "Messages",
    description: "Live chat with shoppers on the website, and its settings.",
    actions: {
      view: "See your own and unassigned chats, and get new-chat alerts",
      view_all: "See chats and history assigned to other teammates",
      reply: "Reply to customers and close conversations",
      share_stock: "Share stock links in a reply",
      assign: "Assign chats to teammates, with a note",
      manage: "Turn chat on or off and edit the greeting and hours",
    },
  },
  {
    key: "settings",
    label: "Store Settings",
    description: "Trading identity, invoice setup, policies and branding.",
    actions: { view: "View settings", update: "Change settings" },
  },
  {
    key: "integrations",
    label: "Integrations",
    description: "eBay, Google, Stripe, email and custom domains, with their credentials.",
    actions: { view: "View integrations", update: "Connect and configure integrations" },
  },
  {
    key: "users",
    label: "User Management",
    description: "Who belongs to this organisation.",
    actions: {
      view: "View members and invitations",
      create: "Invite members",
      update: "Change a member's role or access",
      delete: "Remove members",
    },
  },
  {
    key: "roles",
    label: "Roles & Permissions",
    description: "What each role is allowed to do. People can only give out access they hold themselves.",
    actions: { view: "View roles", create: "Create roles", update: "Edit roles", delete: "Delete roles" },
  },
  {
    key: "activity",
    label: "Activity Log",
    description: "The audit trail of who changed what.",
    actions: { view: "View the activity log" },
  },
];

/** Every valid permission string, e.g. "orders.refund". */
const ALL_PERMISSIONS = PERMISSION_GROUPS.flatMap((group) =>
  Object.keys(group.actions).map((action) => `${group.key}.${action}`),
);

const PERMISSION_SET = new Set(ALL_PERMISSIONS);

function isValidPermission(permission) {
  return PERMISSION_SET.has(permission);
}

/** Entries of `permissions` missing from the catalogue, [] when all valid. */
function unknownPermissions(permissions = []) {
  return permissions.filter((p) => !PERMISSION_SET.has(p));
}

/** Every permission in a group, e.g. groupPermissions("orders"). */
function groupPermissions(groupKey) {
  const group = PERMISSION_GROUPS.find((g) => g.key === groupKey);
  return group ? Object.keys(group.actions).map((action) => `${group.key}.${action}`) : [];
}

module.exports = {
  PERMISSION_GROUPS,
  ALL_PERMISSIONS,
  isValidPermission,
  unknownPermissions,
  groupPermissions,
};
