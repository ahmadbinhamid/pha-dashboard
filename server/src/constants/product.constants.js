// constants/product.constants.js

const PRODUCT_TYPE = Object.freeze({
  PHYSICAL: "physical",
  DIGITAL: "digital",
});

const PRODUCT_STATUS = Object.freeze({
  DRAFT: "draft",
  ACTIVE: "active",
});

const PRODUCT_CONDITION = Object.freeze({
  NEW: "NEW",
  USED: "USED",
});

const PRODUCT_AUTHENTICITY = Object.freeze({
  GENUINE: "Genuine",
  AFTERMARKET: "Aftermarket",
});

// Customer-facing wording, e.g. on invoices.
const PRODUCT_CONDITION_LABEL = Object.freeze({ NEW: "New", USED: "Used" });

// Brand-from-make backfill buckets; only SET is written, the rest are skips.
const BRAND_BACKFILL_OUTCOME = Object.freeze({
  SET: "set",
  ALREADY_BRANDED: "already_branded",
  AFTERMARKET: "aftermarket",
  UNRECOGNISED_AUTHENTICITY: "unrecognised_authenticity",
  NO_MAKE: "no_make",
});

const PRODUCT_SORT = Object.freeze({
  PRICE_LOW_HIGH: "price_low_high",
  PRICE_HIGH_LOW: "price_high_low",
  NEWEST: "newest",
  TOP_RATED: "top_rated",
});

// Mongo sort specs keyed by PRODUCT_SORT value
const PRODUCT_SORT_OPTIONS = Object.freeze({
  [PRODUCT_SORT.PRICE_LOW_HIGH]: { price: 1 },
  [PRODUCT_SORT.PRICE_HIGH_LOW]: { price: -1 },
  [PRODUCT_SORT.NEWEST]: { created_at: -1 },
  [PRODUCT_SORT.TOP_RATED]: { rating: -1, rating_count: -1 },
});

const STOCK_STATUS = Object.freeze({
  IN_STOCK: "in_stock",
  LOW_STOCK: "low_stock",
  OUT_OF_STOCK: "out_of_stock",
});

// Who sees drafts and private fields; counter sales need the full catalogue.
const PRODUCT_STAFF_PERMISSIONS = Object.freeze(["products.view", "orders.create", "orders.update"]);

// Choice combinations one product may generate; each becomes a stored row.
const MAX_PRODUCT_VARIANTS = 500;

// Stripped from guest (storefront) responses.
const PRODUCT_PRIVATE_FIELDS = ["cost_price", "internal_notes", "bay", "digital_file"];

// Display-only; InventorySettings.low_stock_threshold drives restock emails.
const STOCK_LOW_THRESHOLD = 3;

module.exports = {
  PRODUCT_STAFF_PERMISSIONS,
  MAX_PRODUCT_VARIANTS,
  PRODUCT_PRIVATE_FIELDS,
  PRODUCT_TYPE,
  PRODUCT_STATUS,
  PRODUCT_CONDITION,
  PRODUCT_AUTHENTICITY,
  PRODUCT_CONDITION_LABEL,
  BRAND_BACKFILL_OUTCOME,
  PRODUCT_SORT,
  PRODUCT_SORT_OPTIONS,
  STOCK_STATUS,
  STOCK_LOW_THRESHOLD,
};
