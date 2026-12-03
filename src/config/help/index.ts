import type { HelpArticle } from "@/types/help";
import { GETTING_STARTED_ARTICLES } from "./getting-started";
import { PRODUCT_ARTICLES } from "./products";
import { CHANNEL_ARTICLES } from "./channels";
import { ORDER_ARTICLES } from "./orders";
import { CUSTOMER_ARTICLES } from "./customers";
import { STOREFRONT_ARTICLES } from "./storefront";
import { MARKETING_ARTICLES } from "./marketing";
import { SETTINGS_ARTICLES } from "./settings";

export { HELP_CATEGORIES } from "./categories";

export const HELP_ARTICLES: HelpArticle[] = [
  ...GETTING_STARTED_ARTICLES,
  ...PRODUCT_ARTICLES,
  ...CHANNEL_ARTICLES,
  ...ORDER_ARTICLES,
  ...CUSTOMER_ARTICLES,
  ...STOREFRONT_ARTICLES,
  ...MARKETING_ARTICLES,
  ...SETTINGS_ARTICLES,
];
