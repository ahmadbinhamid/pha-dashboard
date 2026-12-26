// services/seo/catalog-seo.service.js
// Search and social overrides for products and categories.

const Product = require("../../models/Product");
const Category = require("../../models/Category");
const { httpError } = require("../../utils/http/httpError");
const { buildAllWordsSearchAnd } = require("../../utils/regex");
const { withAttachmentUrls } = require("../../utils/attachment");
const { withSeoUrls } = require("./content-shared");
const { plainText } = require("../../utils/contentHtml");
const { generateSlug, saveWithUniqueSlug } = require("../../utils/slug");
const redirectService = require("./redirect.service");
const { leadSlugsByTitle } = require("./product-twin.service");
const { PRODUCT_STATUS } = require("../../constants/product.constants");
const { SITEMAP_PRODUCTS_PER_FILE, VEHICLE_PAGE_MIN_PRODUCTS, STOREFRONT_PATH } = require("../../constants/seo.constants");

const SEO_FIELDS = ["meta_title", "meta_description", "og_image", "canonical_url", "noindex"];
// No text of its own anywhere, so search shows only the automatic pattern.
const MISSING_DESCRIPTION = {
  $and: [
    { $or: [{ "seo.meta_description": { $in: ["", null] } }, { seo: { $exists: false } }] },
    { description: { $in: ["", null] } },
  ],
};

const publicProductFilter = (tenantId) => ({ tenant_id: tenantId, is_published_online: true, status: PRODUCT_STATUS.ACTIVE });

/** Dot-path $set for only the SEO fields given. */
const seoSet = (seo) => Object.fromEntries(SEO_FIELDS.filter((f) => seo[f] !== undefined).map((f) => [`seo.${f}`, seo[f]]));

function listFilter(tenantId, { search, missing }, searchFields) {
  const filter = { tenant_id: tenantId };
  const words = buildAllWordsSearchAnd(searchFields, search);
  const and = [...words, ...(missing ? [MISSING_DESCRIPTION] : [])];
  if (and.length) filter.$and = and;
  return filter;
}

async function listProductSeo(tenantId, { skip = 0, limit = 25, ...filters } = {}) {
  const filter = { ...listFilter(tenantId, filters, ["title", "slug", "sku"]), is_published_online: true };
  const [items, total] = await Promise.all([
    Product.find(filter)
      .select("title slug slug_locked description seo attachments")
      .populate("attachments", "file_name")
      .sort({ updated_at: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Product.countDocuments(filter),
  ]);
  return {
    items: items.map((p) => ({
      _id: p._id,
      title: p.title,
      slug: p.slug,
      slug_locked: Boolean(p.slug_locked),
      image: withAttachmentUrls(p.attachments)?.[0]?.url ?? null,
      // What the storefront falls back to when no search description is set.
      description_text: plainText(p.description).slice(0, 320),
      seo: withSeoUrls(p.seo),
    })),
    total,
  };
}

/** Staff-chosen URL: locked against renames, old URL redirected. */
async function applySlug(Model, doc, rawSlug, prefix, tenantId) {
  const base = generateSlug(rawSlug);
  if (!base) throw httpError("Use letters or numbers in the URL", 422);
  const oldSlug = doc.slug;
  doc.slug_locked = true;
  if (base === oldSlug) return doc.save();
  await saveWithUniqueSlug(doc, Model, base, doc._id, { tenantId });
  await redirectService.recordSlugChange(tenantId, prefix, oldSlug, doc.slug);
}

/** Saves SEO fields, and the URL when given, for one product or category. */
async function updateCatalogSeo(Model, { id, tenantId, label, prefix, nameField }, { slug, ...seo }) {
  const doc = await Model.findOne({ _id: id, tenant_id: tenantId });
  if (!doc) throw httpError(`${label} not found`, 404);
  for (const [path, value] of Object.entries(seoSet(seo))) doc.set(path, value);
  if (slug !== undefined) await applySlug(Model, doc, slug, prefix, tenantId);
  else await doc.save();
  const { _id, slug: savedSlug, slug_locked, seo: savedSeo } = doc.toObject();
  return { _id, [nameField]: doc[nameField], slug: savedSlug, slug_locked, seo: withSeoUrls(savedSeo) };
}

async function updateProductSeo(id, tenantId, input) {
  return updateCatalogSeo(Product, { id, tenantId, label: "Product", prefix: STOREFRONT_PATH.PRODUCT, nameField: "title" }, input);
}

async function listCategorySeo(tenantId, { skip = 0, limit = 25, ...filters } = {}) {
  const filter = listFilter(tenantId, filters, ["name", "slug"]);
  const [items, total] = await Promise.all([
    Category.find(filter).select("name slug slug_locked description seo").sort({ name: 1 }).skip(skip).limit(limit).lean(),
    Category.countDocuments(filter),
  ]);
  return { items: items.map((c) => ({ ...c, seo: withSeoUrls(c.seo) })), total };
}

async function updateCategorySeo(id, tenantId, input) {
  return updateCatalogSeo(Category, { id, tenantId, label: "Category", prefix: STOREFRONT_PATH.CATEGORY, nameField: "name" }, input);
}

async function countProductsMissingDescription(tenantId) {
  return Product.countDocuments({ ...publicProductFilter(tenantId), ...MISSING_DESCRIPTION });
}

async function countCategoriesMissingDescription(tenantId) {
  return Category.countDocuments({ tenant_id: tenantId, ...MISSING_DESCRIPTION });
}

const sitemapProductFilter = (tenantId) => ({ ...publicProductFilter(tenantId), "seo.noindex": { $ne: true } });

function countSitemapProducts(tenantId) {
  return Product.countDocuments(sitemapProductFilter(tenantId));
}

/** One sitemap file's products with their main image; `page` is 1-based. */
async function listSitemapProducts(tenantId, page) {
  const rows = await Product.find(sitemapProductFilter(tenantId))
    .select("slug title updated_at attachments")
    .slice("attachments", 1)
    .populate("attachments", "file_name")
    .sort({ _id: 1 })
    .skip((page - 1) * SITEMAP_PRODUCTS_PER_FILE)
    .limit(SITEMAP_PRODUCTS_PER_FILE)
    .lean();
  // A twin's page points search engines at its main copy, so list only that.
  const leads = await leadSlugsByTitle(tenantId, rows.map((p) => p.title));
  return rows.filter((p) => (leads.get(p.title) ?? p.slug) === p.slug).map((p) => ({
    id: String(p._id),
    slug: p.slug,
    title: p.title,
    updated_at: p.updated_at ?? null,
    image: withAttachmentUrls(p.attachments)[0]?.url ?? null,
  }));
}

// Default vehicle plus additional fitments, one row per named make.
const FITMENTS_STAGE = {
  $project: {
    fits: { $concatArrays: [[{ make: "$vehicle.make", model: "$vehicle.model" }], { $ifNull: ["$additional_fitments", []] }] },
  },
};

// Distinct products per key, so a part fitting 3 Hilux years counts once.
const countDistinct = (key) => {
  const fields = key.md ? ["make", "model"] : ["make"];
  const eachField = (build) => Object.fromEntries(fields.map((field) => [field, build(field)]));
  const pageKey = { mk: "$_id.mk", ...(key.md ? { md: "$_id.md" } : {}) };
  return [
    { $group: { _id: { p: "$_id", ...key }, ...eachField((f) => ({ $max: { $trim: { input: `$fits.${f}` } } })) } },
    { $group: { _id: { ...pageKey, ...eachField((f) => `$${f}`) }, count: { $sum: 1 } } },
    // Commonest spelling names the page, so its title never flips.
    { $sort: { count: -1, _id: -1 } },
    { $group: { _id: pageKey, ...eachField((f) => ({ $first: `$_id.${f}` })), count: { $sum: "$count" } } },
    { $match: { count: { $gte: VEHICLE_PAGE_MIN_PRODUCTS } } },
    // Fixed order, so equal counts sharing a URL always resolve the same.
    { $sort: { _id: 1 } },
  ];
};

const trimmed = (path) => ({ $toLower: { $trim: { input: { $ifNull: [path, ""] } } } });

/** Makes and models with enough published parts for their own page. */
async function listVehicleLandings(tenantId) {
  const [result] = await Product.aggregate([
    { $match: publicProductFilter(tenantId) },
    FITMENTS_STAGE,
    { $unwind: "$fits" },
    { $match: { "fits.make": { $nin: [null, ""] } } },
    {
      $facet: {
        makes: countDistinct({ mk: trimmed("$fits.make") }),
        models: [{ $match: { "fits.model": { $nin: [null, ""] } } }, ...countDistinct({ mk: trimmed("$fits.make"), md: trimmed("$fits.model") })],
      },
    },
  ]);
  return groupModelsByMake(result?.makes ?? [], result?.models ?? []);
}

// "Land Cruiser" and "Land-Cruiser" share a URL; the larger spelling wins.
function bySlug(rows, name) {
  const out = new Map();
  for (const row of rows) {
    const label = row[name].trim();
    const slug = generateSlug(label);
    if (slug && !(out.get(slug)?.count >= row.count)) out.set(slug, { key: row._id.mk, label, slug, count: row.count });
  }
  return [...out.values()];
}

function groupModelsByMake(makes, models) {
  const modelsByMake = new Map();
  for (const m of models) modelsByMake.set(m._id.mk, [...(modelsByMake.get(m._id.mk) ?? []), m]);
  return bySlug(makes, "make")
    .map((mk) => ({
      make: mk.label,
      slug: mk.slug,
      count: mk.count,
      models: bySlug(modelsByMake.get(mk.key) ?? [], "model")
        .map(({ label, slug, count }) => ({ model: label, slug, count }))
        .sort((a, b) => b.count - a.count || a.model.localeCompare(b.model)),
    }))
    .sort((a, b) => a.make.localeCompare(b.make));
}

/** Categories with at least one part to show; empty pages read as thin. */
async function cursorSitemapCategories(tenantId) {
  const stocked = await Product.distinct("categories", publicProductFilter(tenantId));
  return Category.find({ _id: { $in: stocked }, tenant_id: tenantId, "seo.noindex": { $ne: true } }).select("slug updated_at").lean().cursor();
}

module.exports = {
  publicProductFilter,
  FITMENTS_STAGE,
  trimmed,
  listProductSeo,
  updateProductSeo,
  listCategorySeo,
  updateCategorySeo,
  countProductsMissingDescription,
  countCategoriesMissingDescription,
  countSitemapProducts,
  listSitemapProducts,
  listVehicleLandings,
  cursorSitemapCategories,
};
