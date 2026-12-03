import type { HelpCategory } from "@/types/help";

// Display order of the Help Centre sections.
export const HELP_CATEGORIES: HelpCategory[] = [
  { key: "getting-started", label: "Getting started", description: "Find your way around Parts Manager." },
  { key: "products", label: "Products & inventory", description: "Add parts, photos, categories, stock and tags." },
  { key: "channels", label: "Sales channels", description: "Publish products to eBay, Meta and Google Shopping." },
  { key: "orders", label: "Orders, invoices & payments", description: "Create orders, send invoices and take payments." },
  { key: "customers", label: "Customers", description: "Manage customers and business accounts." },
  { key: "storefront", label: "Storefront & SEO", description: "Run your online store, blog and search settings." },
  { key: "marketing", label: "Marketing", description: "Email campaigns, follow-ups and discounts." },
  { key: "settings", label: "Settings & team", description: "Store details, integrations, users and roles." },
];
