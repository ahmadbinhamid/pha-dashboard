// Permission keys, mirroring the server catalogue served by /roles/permissions.

export const PERMISSIONS = {
  dashboard: {
    view: "dashboard.view",
    inventoryValue: "dashboard.inventory_value",
    lowStock: "dashboard.low_stock",
    pendingOrders: "dashboard.pending_orders",
    syncStability: "dashboard.sync_stability",
    revenue: "dashboard.revenue",
    orderVolume: "dashboard.order_volume",
    channels: "dashboard.channels",
    activity: "dashboard.activity",
    criticalStock: "dashboard.critical_stock",
    salesToday: "dashboard.sales_today",
    avgOrderValue: "dashboard.avg_order_value",
    grossProfit: "dashboard.gross_profit",
    unpaidInvoices: "dashboard.unpaid_invoices",
    refunds: "dashboard.refunds",
    newCustomers: "dashboard.new_customers",
    salesByPerson: "dashboard.sales_by_person",
    topProducts: "dashboard.top_products",
    topCustomers: "dashboard.top_customers",
    salesByChannel: "dashboard.sales_by_channel",
    salesByCategory: "dashboard.sales_by_category",
    slowStock: "dashboard.slow_stock",
  },
  products: {
    view: "products.view",
    create: "products.create",
    update: "products.update",
    delete: "products.delete",
  },
  categories: {
    view: "categories.view",
    create: "categories.create",
    update: "categories.update",
    delete: "categories.delete",
  },
  inventory: { view: "inventory.view", update: "inventory.update", export: "inventory.export" },
  tags: { view: "tags.view", print: "tags.print", update: "tags.update" },
  orders: {
    view: "orders.view",
    create: "orders.create",
    update: "orders.update",
    delete: "orders.delete",
    refund: "orders.refund",
    export: "orders.export",
  },
  payments: {
    view: "payments.view",
    create: "payments.create",
    refund: "payments.refund",
    export: "payments.export",
  },
  customers: {
    view: "customers.view",
    create: "customers.create",
    update: "customers.update",
    delete: "customers.delete",
  },
  businesses: {
    view: "businesses.view",
    create: "businesses.create",
    update: "businesses.update",
    delete: "businesses.delete",
  },
  listings: {
    view: "listings.view",
    create: "listings.create",
    update: "listings.update",
    delete: "listings.delete",
  },
  reports: { view: "reports.view", export: "reports.export", schedule: "reports.schedule" },
  locations: {
    view: "locations.view",
    create: "locations.create",
    update: "locations.update",
    delete: "locations.delete",
  },
  shipping: { view: "shipping.view", update: "shipping.update" },
  storefront: { view: "storefront.view", update: "storefront.update" },
  discounts: {
    view: "discounts.view",
    create: "discounts.create",
    update: "discounts.update",
    delete: "discounts.delete",
  },
  oneTimeDiscounts: {
    view: "one_time_discounts.view",
    create: "one_time_discounts.create",
    send: "one_time_discounts.send",
    update: "one_time_discounts.update",
  },
  seo: {
    view: "seo.view",
    create: "seo.create",
    update: "seo.update",
    delete: "seo.delete",
    publish: "seo.publish",
  },
  campaigns: {
    view: "campaigns.view",
    create: "campaigns.create",
    update: "campaigns.update",
    delete: "campaigns.delete",
    send: "campaigns.send",
  },
  automations: { view: "automations.view", update: "automations.update", send: "automations.send" },
  followUps: {
    view: "follow_ups.view",
    create: "follow_ups.create",
    update: "follow_ups.update",
    delete: "follow_ups.delete",
    send: "follow_ups.send",
  },
  feedback: { view: "feedback.view" },
  contacts: {
    view: "contacts.view",
    create: "contacts.create",
    update: "contacts.update",
    delete: "contacts.delete",
    export: "contacts.export",
  },
  messages: {
    view: "messages.view",
    viewAll: "messages.view_all",
    reply: "messages.reply",
    shareStock: "messages.share_stock",
    assign: "messages.assign",
    manage: "messages.manage",
  },
  settings: { view: "settings.view", update: "settings.update" },
  integrations: { view: "integrations.view", update: "integrations.update" },
  users: { view: "users.view", create: "users.create", update: "users.update", delete: "users.delete" },
  roles: { view: "roles.view", create: "roles.create", update: "roles.update", delete: "roles.delete" },
  activity: { view: "activity.view" },
} as const;

type PermissionCatalogue = typeof PERMISSIONS;

/** Any `group.action` key the server enforces. */
export type Permission = {
  [G in keyof PermissionCatalogue]: PermissionCatalogue[G][keyof PermissionCatalogue[G]];
}[keyof PermissionCatalogue];

/** One permission, or a list where holding any one is enough. */
export type PermissionCheck = Permission | readonly Permission[];
