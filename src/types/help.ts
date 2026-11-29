import type { Permission } from "@/config/permissions";

export type HelpCategoryKey =
  | "getting-started"
  | "products"
  | "channels"
  | "orders"
  | "customers"
  | "storefront"
  | "marketing"
  | "settings";

export interface HelpCategory {
  key: HelpCategoryKey;
  label: string;
  description: string;
}

export interface HelpStep {
  title: string;
  // Plain text; blank lines split paragraphs.
  body: string;
  // Path under /help, e.g. "/help/products/add-product-1.png".
  image?: string;
  imageAlt?: string;
  tip?: string;
}

export interface HelpArticle {
  slug: string;
  title: string;
  summary: string;
  category: HelpCategoryKey;
  // Hidden from users without it; omitted means everyone can read it.
  permission?: Permission;
  keywords?: string[];
  steps: HelpStep[];
  // Slugs of follow-on articles.
  related?: string[];
}
