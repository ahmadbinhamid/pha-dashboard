// services/seo/catalog-seo.service.js
// Search and social overrides for products and categories.

const Product = require("../../models/Product");
const Category = require("../../models/Category");
const { httpError } = require("../../utils/http/httpError");
const { buildAllWordsSearchAnd } = require("../../utils/regex");
const { withAttachmentUrls } = require("../../utils/attachment");
const { withSeoUrls } = require("./content-shared");
const { plainText } = require("../../utils/contentHtml");
const { generateSlug } = require("../../utils/slug");
const { PRODUCT_STATUS } = require("../../constants/product.constants");
const { SITEMAP_PRODUCTS_PER_FILE, VEHICLE_PAGE_MIN_PRODUCTS } = require("../../constants/seo.constants");

const SEO_FIELDS = ["meta_title", "meta_description", "og_image", "canonical_url", "noindex"];
// No own meta description: the storefront falls back to the product text.
const MISSING_DESCRIPTION = { $or: [{ "seo.meta_description": { $in: ["", null] } }, { seo: { $exists: false } }] };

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
      .select("title slug description seo attachments")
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
      image: withAttachmentUrls(p.attachments)?.[0]?.url ?? null,
      // What the storefront falls back to when no search description is set.
      description_text: plainText(p.description).slice(0, 320),
      seo: withSeoUrls(p.seo),
    })),
    total,
  };
}

async function updateProductSeo(id, tenantId, seo) {
  const updated = await Product.findOneAndUpdate({ _id: id, tenant_id: tenantId }, { $set: seoSet(seo) }, { new: true, runValidators: true })
    .select("title slug seo")
    .lean();
  if (!updated) throw httpError("Product not found", 404);
  return { ...updated, seo: withSeoUrls(updated.seo) };
}

async function listCategorySeo(tenantId, { skip = 0, limit = 25, ...filters } = {}) {
  const filter = listFilter(tenantId, filters, ["name", "slug"]);
  const [items, total] = await Promise.all([
    Category.find(filter).select("name slug description seo").sort({ name: 1 }).skip(skip).limit(limit).lean(),
    Category.countDocuments(filter),
  ]);
  return { items: items.map((c) => ({ ...c, seo: withSeoUrls(c.seo) })), total };
}

async function updateCategorySeo(id, tenantId, seo) {
  const updated = await Category.findOneAndUpdate({ _id: id, tenant_id: tenantId }, { $set: seoSet(seo) }, { new: true, runValidators: true })
    .select("name slug seo")
    .lean();
  if (!updated) throw httpError("Category not found", 404);
  return { ...updated, seo: withSeoUrls(updated.seo) };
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
  return rows.map((p) => ({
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
const countDistinct = (key) => [
  { $group: { _id: { p: "$_id", ...key }, make: { $first: "$fits.make" }, model: { $first: "$fits.model" } } },
  { $group: { _id: { mk: "$_id.mk", ...(key.md ? { md: "$_id.md" } : {}) }, make: { $first: "$make" }, model: { $first: "$model" }, count: { $sum: 1 } } },
  { $match: { count: { $gte: VEHICLE_PAGE_MIN_PRODUCTS } } },
];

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

function cursorSitemapCategories(tenantId) {
  return Category.find({ tenant_id: tenantId, "seo.noindex": { $ne: true } }).select("slug updated_at").lean().cursor();
}

module.exports = {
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
