// config/permissions.js
// Every grantable `group.action`, roles validate against it, the UI reads it.

const PERMISSION_GROUPS = [
  {
    key: "dashboard",
    label: "Dashboard",
    description: "The landing page's figures and charts.",
    actions: { view: "View the dashboard" },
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
    key: "listings",
    label: "Listings",
    description: "What is published to eBay and Google Shopping.",
    actions: { view: "View listings", create: "Create listings", update: "Edit and push listings", delete: "End listings" },
  },
  {
    key: "reports",
    label: "Reports",
    description: "Revenue, profitability and stock-velocity reporting.",
    actions: { view: "View reports", export: "Export report data" },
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
    description: "Email campaigns, newsletters and the contacts they go to.",
    actions: {
      view: "View campaigns and contacts",
      create: "Create campaigns, add and import contacts",
      update: "Edit campaigns and contacts",
      delete: "Delete campaigns and contacts",
      send: "Send, schedule and pause campaigns",
      export: "Export contacts",
    },
  },
  {
    key: "messages",
    label: "Messages",
    description: "Live chat with shoppers on the website, and its settings.",
    actions: {
      view: "See conversations and get new-chat alerts",
      reply: "Reply to customers and close conversations",
      assign: "Assign conversations to teammates",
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
