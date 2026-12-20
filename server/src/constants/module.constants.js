// constants/module.constants.js
// Module/integration registry: kinds, key rules and the seeded catalogue.

const MODULE_KIND = Object.freeze({
  MODULE: "module",
  INTEGRATION: "integration",
});

// Integration keys the code gates; registry rows for them use the same key.
const INTEGRATION_KEY = Object.freeze({
  EBAY: "ebay",
  GOOGLE_MERCHANT: "google_merchant",
  META: "meta",
  MAILJET: "mailjet",
  STRIPE: "stripe",
  GOOGLE_BUSINESS_PROFILE: "google_business_profile",
});

// Listing platform (MARKETPLACE_PLATFORM) to the integration it needs.
const LISTING_PLATFORM_INTEGRATION = Object.freeze({
  ebay: INTEGRATION_KEY.EBAY,
  google: INTEGRATION_KEY.GOOGLE_MERCHANT,
  meta: INTEGRATION_KEY.META,
});

// Lowercase snake_case; stored on tenants, so never renamed once created.
const MODULE_KEY_PATTERN = /^[a-z][a-z0-9_]{1,39}$/;

const MODULE_LIMITS = Object.freeze({ NAME_MAX: 80, DESCRIPTION_MAX: 300 });

// Registry rows are read by every tenant request; one query a minute.
const MODULE_REGISTRY_CACHE_MS = 60_000;

// Seeded once (insert-only); after that the console owns every field.
const DEFAULT_MODULES = Object.freeze([
  {
    key: "inventory_management",
    name: "Inventory Management",
    description: "Products, categories, stock levels, locations and shelf tags.",
    permission_groups: ["products", "categories", "inventory", "tags", "locations"],
  },
  {
    key: "pos",
    name: "POS",
    description: "In-store sales, payments and receipts.",
    permission_groups: ["orders", "payments"],
  },
  {
    key: "invoicing",
    name: "Invoicing",
    description: "Orders, invoices, payment links and refunds.",
    permission_groups: ["orders", "payments"],
  },
  {
    key: "crm",
    name: "Customer Management / CRM",
    description: "Customer and business records with their order history.",
    permission_groups: ["customers", "businesses"],
  },
  {
    key: "supplier_management",
    name: "Supplier Management",
    description: "Suppliers and purchasing. Recorded now, delivered in a later release.",
    permission_groups: [],
  },
  {
    key: "online_storefront",
    name: "Online Storefront",
    description: "The online store, its content, discounts and shipping.",
    permission_groups: ["storefront", "discounts", "one_time_discounts", "shipping"],
  },
  {
    key: "marketplace_listings",
    name: "Marketplace Listings",
    description: "Publish products to eBay, Google Shopping and Meta.",
    permission_groups: ["listings"],
  },
  {
    key: "campaigns",
    name: "Campaign Management & Email Marketing",
    description: "Email campaigns, newsletters, automations and contacts.",
    permission_groups: ["campaigns", "automations", "follow_ups", "feedback", "contacts"],
  },
  {
    key: "seo_content",
    name: "SEO & Content Management",
    description: "Blog articles, custom pages, redirects and search settings.",
    permission_groups: ["seo"],
  },
  {
    key: "live_chat",
    name: "Live Chat",
    description: "Chat with shoppers on the website.",
    permission_groups: ["messages"],
  },
  {
    key: "reports",
    name: "Reports & Analytics",
    description: "Revenue, profitability and stock-velocity reporting.",
    permission_groups: ["reports"],
  },
].map((m, i) => ({ ...m, kind: MODULE_KIND.MODULE, sort_order: (i + 1) * 10 })));

const DEFAULT_INTEGRATIONS = Object.freeze([
  {
    key: INTEGRATION_KEY.EBAY,
    name: "eBay",
    description: "List products on eBay and import eBay orders.",
  },
  {
    key: INTEGRATION_KEY.GOOGLE_MERCHANT,
    name: "Google Merchant Center",
    description: "Show products in Google Shopping.",
  },
  {
    key: INTEGRATION_KEY.META,
    name: "Meta (Facebook & Instagram)",
    description: "Sync the catalogue to Facebook and Instagram shops.",
  },
  {
    key: INTEGRATION_KEY.MAILJET,
    name: "Mailjet",
    description: "Send marketing email from the dealer's own Mailjet account.",
  },
  {
    key: INTEGRATION_KEY.STRIPE,
    name: "Stripe",
    description: "Take card payments online and through payment links.",
  },
  {
    key: INTEGRATION_KEY.GOOGLE_BUSINESS_PROFILE,
    name: "Google Business Profile",
    description: "Manage the dealer's Google Business listing.",
  },
].map((m, i) => ({ ...m, kind: MODULE_KIND.INTEGRATION, permission_groups: [], sort_order: (i + 1) * 10 })));

module.exports = {
  MODULE_KIND,
  INTEGRATION_KEY,
  LISTING_PLATFORM_INTEGRATION,
  MODULE_KEY_PATTERN,
  MODULE_LIMITS,
  MODULE_REGISTRY_CACHE_MS,
  DEFAULT_MODULES,
  DEFAULT_INTEGRATIONS,
};
