// SEO & content: tabs, limits, badges and option lists.

import type { CatalogSeoKind, ContentState, SeoHealthKey, MetaTemplateKey, PageMetaKey, RedirectType, SeoMeta, SeoTab } from "@/types/seo";

type BadgeVariant = "default" | "ok" | "warn" | "danger" | "muted" | "outline";

export const SEO_BASE_PATH = "/seo";
export const SEO_TABS: readonly SeoTab[] = ["health", "articles", "pages", "products", "categories", "redirects", "settings"];

export const SEO_TAB_LABEL: Record<SeoTab, string> = {
  health: "Health",
  articles: "Blog",
  pages: "Pages",
  products: "Product SEO",
  categories: "Category SEO",
  redirects: "Redirects",
  settings: "Site settings",
};

// Mirrors server META_LIMITS: Google truncates past the soft limits.
export const META_LIMITS = { title: 60, description: 160, titleMax: 120, descriptionMax: 320 } as const;

export const CONTENT_STATE_BADGE: Record<ContentState, { label: string; variant: BadgeVariant }> = {
  draft: { label: "Draft", variant: "muted" },
  scheduled: { label: "Scheduled", variant: "warn" },
  published: { label: "Published", variant: "ok" },
};

export const CONTENT_STATUS_FILTER_OPTIONS = [
  { value: "all", label: "All" },
  { value: "published", label: "Published" },
  { value: "draft", label: "Draft" },
];

export const REDIRECT_TYPE_OPTIONS: { value: `${RedirectType}`; label: string }[] = [
  { value: "301", label: "301 · Permanent (moves SEO value)" },
  { value: "302", label: "302 · Temporary" },
];

export const PAGE_META_LABEL: Record<PageMetaKey, { label: string; path: string }> = {
  home: { label: "Home page", path: "/" },
  shop: { label: "Shop", path: "/shop" },
  categories: { label: "All categories", path: "/categories" },
  bundles: { label: "Bundles", path: "/bundles" },
  blog: { label: "Blog", path: "/blog" },
  parts: { label: "Shop by vehicle", path: "/parts" },
  about: { label: "About us", path: "/about" },
  contact: { label: "Contact us", path: "/contact" },
  returns_policy: { label: "Returns policy", path: "/returns-policy" },
  shipping_policy: { label: "Shipping policy", path: "/shipping-policy" },
};

// Tokens mirror server META_TEMPLATE_TOKENS; "{brand: by }" adds text if set.
export const META_TEMPLATE_LABEL: Record<MetaTemplateKey, { label: string; example: string; tokens: string[] }> = {
  product: { label: "Product pages", example: "/product/…", tokens: ["title", "condition", "brand", "part_number", "category", "vehicle", "site"] },
  category: { label: "Category pages", example: "/shop/…", tokens: ["name", "site"] },
  vehicle: { label: "Vehicle pages", example: "/parts/toyota/hilux", tokens: ["vehicle", "count", "site"] },
  blog_tag: { label: "Blog tag pages", example: "/blog/tag/…", tokens: ["tag", "site"] },
};

// Mirrors server MAX_KEYWORDS / KEYWORD_MAX.
export const MAX_KEYWORDS = 20;
export const KEYWORD_MAX = 60;

export const EMPTY_SEO_META: SeoMeta = {
  meta_title: "",
  meta_description: "",
  og_image: "",
  canonical_url: "",
  noindex: false,
};

// Storefront URL prefix per catalogue kind; mirrors server STOREFRONT_PATH.
export const CATALOG_SEO_PATH: Record<CatalogSeoKind, string> = { products: "/product", categories: "/shop" };

type HealthTarget = "product" | "category" | "article" | "page" | "none";

// What each health check means, how much it matters and where to fix it.
export const SEO_HEALTH_ISSUES: Record<SeoHealthKey, { title: string; why: string; tone: "danger" | "warn" | "muted"; target: HealthTarget }> = {
  duplicate_titles: { title: "Products sharing a title", why: "Google may show only one of them. Add the fitment or part number to tell them apart.", tone: "danger", target: "product" },
  duplicate_descriptions: { title: "Products sharing a search description", why: "Copied descriptions make pages look alike to Google.", tone: "warn", target: "product" },
  automatic_text_only: { title: "Products with no description", why: "They show the automatic pattern; a written description ranks and converts better.", tone: "warn", target: "product" },
  thin_products: { title: "Very short product descriptions", why: "A sentence or two gives Google little to rank. Add fitment, specs and what's in the box.", tone: "warn", target: "product" },
  no_images: { title: "Products without images", why: "No image means no Google Images traffic and fewer clicks.", tone: "danger", target: "product" },
  images_without_alt: { title: "Products with images missing alt text", why: "Alt text falls back to the title; describing each photo helps image search.", tone: "muted", target: "product" },
  categories_without_text: { title: "Categories without a description", why: "A short intro on each category page helps it rank for that kind of part.", tone: "warn", target: "category" },
  thin_articles: { title: "Short blog posts", why: "Posts under about 250 words rarely rank.", tone: "muted", target: "article" },
  thin_pages: { title: "Short website pages", why: "Thin pages can drag down how Google sees the site.", tone: "muted", target: "page" },
  hidden_products: { title: "Products hidden from Google", why: "These are set to noindex. Check that's intended.", tone: "muted", target: "product" },
  not_found: { title: "Broken links visitors hit", why: "Addresses that showed a 'not found' page. Redirect them below.", tone: "danger", target: "none" },
};

export const MAX_ARTICLE_TAGS = 15;
export const SEO_IMAGE_MAX_BYTES = 10 * 1024 * 1024;
