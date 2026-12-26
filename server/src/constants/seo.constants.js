// constants/seo.constants.js
// Blog, custom pages, redirects and site-wide SEO settings.

const CONTENT_STATUS = Object.freeze({ DRAFT: "draft", PUBLISHED: "published" });

const REDIRECT_TYPE = Object.freeze({ PERMANENT: 301, TEMPORARY: 302 });

// What Google shows before truncating; longer text is allowed, just warned.
const META_LIMITS = Object.freeze({ TITLE: 60, DESCRIPTION: 160, TITLE_MAX: 120, DESCRIPTION_MAX: 320 });

const SLUG_MAX = 120;
const TAG_MAX = 40;
const MAX_TAGS = 15;
const ARTICLE_PAGE_SIZE = 12;
const RELATED_ARTICLES = 3;
// Google's per-file cap is 50,000 URLs; stay under it with headroom.
const SITEMAP_MAX_URLS = 45000;
// Products per sitemap file; small files regenerate fast and cache well.
const SITEMAP_PRODUCTS_PER_FILE = 10000;
// Fewer published parts than this makes a vehicle page thin, so none.
const VEHICLE_PAGE_MIN_PRODUCTS = 3;
// Model codes named in a listing's copy, most common first.
const LISTING_FACTS_MAX_SERIES = 6;
const READING_WORDS_PER_MINUTE = 220;
const EXCERPT_LENGTH = 200;

// Storefront paths a redirect may never hijack.
const PROTECTED_PATH_PREFIXES = Object.freeze(["/cart", "/checkout", "/api", "/sitemap.xml", "/sitemaps", "/robots.txt"]);

const NOT_FOUND_RETENTION_DAYS = 90;
// File types a storefront never serves; .html stays, old stores used it.
const PROBE_EXTENSIONS =
  "php\\d?|aspx?|jspx?|jsf|cgi|cfm|do|action|idq|ida|swf|dll|exe|sh|pl|py|env|ini|conf|config|cnf|ya?ml|json|log|bak|old|swp|sql|zip|rar|7z|tar|t?gz|js|css|map|ico|png|jpe?g|gif|svg|webp|txt|xml";
// Scanner paths with no telltale extension, plus common admin panels.
const PROBE_PREFIXES = "wp-|admin|phpmyadmin|nessus|(cgi-bin|xmldata|qip|home\\.htm)(/|$)";
// Bot probes; "/." is any hidden file or folder, e.g. /.git/config.
const NOT_FOUND_IGNORED = new RegExp(`\\.(${PROBE_EXTENSIONS})$|/\\.|^/(${PROBE_PREFIXES})`, "i");

// Health check thresholds: below these a page reads thin to Google.
const SEO_HEALTH = Object.freeze({ THIN_PRODUCT_CHARS: 200, THIN_PAGE_CHARS: 1500, SAMPLE_SIZE: 5 });

// Storefront URL prefix per kind, for redirects when a slug changes.
const STOREFRONT_PATH = Object.freeze({ PRODUCT: "/product", CATEGORY: "/shop", ARTICLE: "/blog", PAGE: "/pages" });

// Auto-meta patterns staff can reword; tokens are filled per item.
const META_TEMPLATE_TOKENS = Object.freeze({
  product: ["title", "condition", "brand", "part_number", "category", "vehicle", "site"],
  category: ["name", "site"],
  vehicle: ["vehicle", "count", "site"],
  blog_tag: ["tag", "site"],
});
const META_TEMPLATE_KEYS = Object.freeze(Object.keys(META_TEMPLATE_TOKENS));

// Bing still reads meta keywords; Google ignores them, so keep it short.
const MAX_KEYWORDS = 20;
const KEYWORD_MAX = 60;

// Built-in storefront pages whose meta the SEO team can override.
const PAGE_META_KEYS = Object.freeze([
  "home",
  "shop",
  "categories",
  "bundles",
  "blog",
  "parts",
  "about",
  "contact",
  "returns_policy",
  "shipping_policy",
]);

// Dead paths remembered per store; past this the stalest make room.
const MAX_NOT_FOUND_PATHS = 2000;

module.exports = {
  MAX_NOT_FOUND_PATHS,
  CONTENT_STATUS,
  REDIRECT_TYPE,
  META_LIMITS,
  SLUG_MAX,
  TAG_MAX,
  MAX_TAGS,
  ARTICLE_PAGE_SIZE,
  RELATED_ARTICLES,
  SITEMAP_MAX_URLS,
  SITEMAP_PRODUCTS_PER_FILE,
  VEHICLE_PAGE_MIN_PRODUCTS,
  LISTING_FACTS_MAX_SERIES,
  READING_WORDS_PER_MINUTE,
  EXCERPT_LENGTH,
  PROTECTED_PATH_PREFIXES,
  STOREFRONT_PATH,
  NOT_FOUND_RETENTION_DAYS,
  NOT_FOUND_IGNORED,
  SEO_HEALTH,
  PAGE_META_KEYS,
  META_TEMPLATE_TOKENS,
  META_TEMPLATE_KEYS,
  MAX_KEYWORDS,
  KEYWORD_MAX,
};
