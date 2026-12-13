// services/seo/seo-health.service.js
// Store-wide SEO checks: duplicates, thin pages, missing images and 404s.

const Product = require("../../models/Product");
const Category = require("../../models/Category");
const Article = require("../../models/Article");
const ContentPage = require("../../models/ContentPage");
const notFoundService = require("./not-found.service");
const { toObjectId } = require("../../utils/objectId");
const { PRODUCT_STATUS } = require("../../constants/product.constants");
const { CONTENT_STATUS, SEO_HEALTH } = require("../../constants/seo.constants");

const { SAMPLE_SIZE } = SEO_HEALTH;

const liveProducts = (tenantId) => ({
  tenant_id: toObjectId(tenantId),
  is_published_online: true,
  status: PRODUCT_STATUS.ACTIVE,
  deleted_at: null,
});

const blank = (field) => ({ $in: [`$${field}`, ["", null]] });
const textLength = (field) => ({ $strLenCP: { $ifNull: [`$${field}`, ""] } });
const sample = (doc, nameField = "title") => ({ id: String(doc._id), name: doc[nameField], slug: doc.slug });

/** Count and first few matches of a filter, as one issue row. */
async function filterIssue(Model, filter, nameField = "title") {
  const [count, docs] = await Promise.all([
    Model.countDocuments(filter),
    Model.find(filter).select(`${nameField} slug`).limit(SAMPLE_SIZE).lean(),
  ]);
  return { count, samples: docs.map((d) => sample(d, nameField)) };
}

/** Groups of live products sharing one value, e.g. the same title. */
async function duplicateIssue(tenantId, valueExpr, extraMatch = {}) {
  const groups = await Product.aggregate([
    { $match: { ...liveProducts(tenantId), ...extraMatch } },
    { $group: { _id: valueExpr, n: { $sum: 1 }, items: { $push: { _id: "$_id", title: "$title", slug: "$slug" } } } },
    { $match: { _id: { $nin: ["", null] }, n: { $gt: 1 } } },
    { $sort: { n: -1 } },
    { $facet: { total: [{ $group: { _id: null, products: { $sum: "$n" } } }], top: [{ $limit: SAMPLE_SIZE }] } },
  ]);
  const { total, top } = groups[0];
  return { count: total[0]?.products ?? 0, samples: top.map((g) => sample(g.items[0])) };
}

async function productsWithoutAlt(tenantId) {
  const [row] = await Product.aggregate([
    { $match: { ...liveProducts(tenantId), "attachments.0": { $exists: true } } },
    { $lookup: { from: "attachments", localField: "attachments", foreignField: "_id", as: "imgs", pipeline: [{ $project: { alt: 1 } }] } },
    { $match: { imgs: { $elemMatch: { alt: { $in: ["", null] } } } } },
    { $facet: { total: [{ $count: "n" }], top: [{ $limit: SAMPLE_SIZE }, { $project: { title: 1, slug: 1 } }] } },
  ]);
  return { count: row.total[0]?.n ?? 0, samples: row.top.map((d) => sample(d)) };
}

const thinContent = (field) => ({ $expr: { $lt: [textLength(field), SEO_HEALTH.THIN_PAGE_CHARS] } });

/** Every check at once; each result is { key, count, samples }. */
async function getSeoHealth(tenantId) {
  const live = liveProducts(tenantId);
  const noOwnDescription = { $expr: { $and: [blank("description"), blank("seo.meta_description")] } };
  const checks = {
    duplicate_titles: duplicateIssue(tenantId, { $toLower: { $trim: { input: "$title" } } }),
    duplicate_descriptions: duplicateIssue(tenantId, "$seo.meta_description"),
    automatic_text_only: filterIssue(Product, { ...live, ...noOwnDescription }),
    thin_products: filterIssue(Product, {
      ...live,
      $expr: { $and: [{ $not: blank("description") }, { $lt: [textLength("description"), SEO_HEALTH.THIN_PRODUCT_CHARS] }] },
    }),
    no_images: filterIssue(Product, { ...live, "attachments.0": { $exists: false } }),
    images_without_alt: productsWithoutAlt(tenantId),
    categories_without_text: filterIssue(Category, { tenant_id: tenantId, ...noOwnDescription }, "name"),
    thin_articles: filterIssue(Article, { tenant_id: tenantId, status: CONTENT_STATUS.PUBLISHED, ...thinContent("body_html") }),
    thin_pages: filterIssue(ContentPage, { tenant_id: tenantId, status: CONTENT_STATUS.PUBLISHED, ...thinContent("body_html") }),
    hidden_products: filterIssue(Product, { ...live, "seo.noindex": true }),
    not_found: notFoundService.countMisses(tenantId).then((count) => ({ count, samples: [] })),
  };
  const results = await Promise.all(Object.values(checks));
  const issues = Object.keys(checks).map((key, i) => ({ key, ...results[i] }));
  const products = await Product.countDocuments(live);
  return { products, issues, checked_at: new Date() };
}

module.exports = { getSeoHealth };
