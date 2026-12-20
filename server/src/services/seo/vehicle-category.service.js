// services/seo/vehicle-category.service.js
// Pages like "Range Rover Sport headlights", and the facts their copy uses.

const mongoose = require("mongoose");
const Product = require("../../models/Product");
const Category = require("../../models/Category");
const { buildFitmentFilter } = require("../../utils/productFilter");
const { exactMatchRegex } = require("../../utils/regex");
const { PRODUCT_AUTHENTICITY, PRODUCT_CONDITION } = require("../../constants/product.constants");
const { VEHICLE_PAGE_MIN_PRODUCTS, LISTING_FACTS_MAX_SERIES } = require("../../constants/seo.constants");
const { publicProductFilter, FITMENTS_STAGE, trimmed, listVehicleLandings } = require("./catalog-seo.service");

const rowKey = (make, model) => `${make.trim().toLowerCase()}|${(model ?? "").trim().toLowerCase()}`;

// Distinct products per vehicle and category; `model` null counts the make.
const countPerCategory = (model) => [
  { $group: { _id: { p: "$_id", mk: trimmed("$fits.make"), md: model, c: "$categories" } } },
  { $group: { _id: { mk: "$_id.mk", md: "$_id.md", c: "$_id.c" }, count: { $sum: 1 } } },
  { $match: { count: { $gte: VEHICLE_PAGE_MIN_PRODUCTS } } },
];

/** Map of "make|model" to its { category id, count } rows. */
async function countVehicleCategories(tenantId) {
  const [result] = await Product.aggregate([
    { $match: { ...publicProductFilter(tenantId), "categories.0": { $exists: true } } },
    { $project: { ...FITMENTS_STAGE.$project, categories: 1 } },
    { $unwind: "$fits" },
    { $match: { "fits.make": { $nin: [null, ""] } } },
    { $unwind: "$categories" },
    {
      $facet: {
        makes: countPerCategory(null),
        models: [{ $match: { "fits.model": { $nin: [null, ""] } } }, ...countPerCategory(trimmed("$fits.model"))],
      },
    },
  ]);
  const byVehicle = new Map();
  for (const { _id, count } of [...(result?.makes ?? []), ...(result?.models ?? [])]) {
    const key = rowKey(_id.mk, _id.md);
    byVehicle.set(key, [...(byVehicle.get(key) ?? []), { id: String(_id.c), count }]);
  }
  return byVehicle;
}

async function indexableCategories(tenantId) {
  const rows = await Category.find({ tenant_id: tenantId, "seo.noindex": { $ne: true } }).select("name slug").lean();
  return new Map(rows.map((c) => [String(c._id), c]));
}

/** Make or model plus category pages with enough parts to be worth a URL. */
async function listVehicleCategories(tenantId, landings) {
  const [vehicles, counts, categories] = await Promise.all([
    landings ?? listVehicleLandings(tenantId),
    countVehicleCategories(tenantId),
    indexableCategories(tenantId),
  ]);

  // A category holding all of a vehicle's parts repeats the vehicle page.
  const rowsFor = (make, model) =>
    (counts.get(rowKey(make.make, model?.model)) ?? [])
      .filter(({ id, count }) => categories.has(id) && count < (model ?? make).count)
      .map(({ id, count }) => ({
        make: make.make,
        make_slug: make.slug,
        model: model?.model ?? null,
        model_slug: model?.slug ?? null,
        category_id: id,
        category: categories.get(id).name,
        category_slug: categories.get(id).slug,
        count,
      }));

  return vehicles.flatMap((make) => {
    const modelRows = make.models.flatMap((model) => rowsFor(make, model));
    const modelSlugs = new Set(make.models.map((m) => m.slug));
    // Skips a make page that one model's page already covers in full.
    const repeated = new Set(modelRows.map((r) => `${r.category_id}|${r.count}`));
    const makeRows = rowsFor(make, null).filter((r) => !modelSlugs.has(r.category_slug) && !repeated.has(`${r.category_id}|${r.count}`));
    return [...makeRows, ...modelRows].sort((a, b) => b.count - a.count);
  });
}

const countWhere = (field, value) => ({ $sum: { $cond: [{ $eq: [`$${field}`, value] }, 1, 0] } });

const TOTALS_STAGE = {
  $group: {
    _id: null,
    count: { $sum: 1 },
    // A 0 price means "not priced yet", so it never counts as the cheapest.
    price_min: { $min: { $cond: [{ $gt: ["$price", 0] }, "$price", null] } },
    price_max: { $max: "$price" },
    genuine: countWhere("authenticity", PRODUCT_AUTHENTICITY.GENUINE),
    aftermarket: countWhere("authenticity", PRODUCT_AUTHENTICITY.AFTERMARKET),
    used: countWhere("condition", PRODUCT_CONDITION.USED),
  },
};

// Years and model codes of the matching fitments only, not a part's others.
function fitmentStages({ make, model }) {
  const match = { "fits.make": exactMatchRegex(make), ...(model && { "fits.model": exactMatchRegex(model) }) };
  return [
    { $project: { fits: { $concatArrays: [["$vehicle"], { $ifNull: ["$additional_fitments", []] }] } } },
    { $unwind: "$fits" },
    { $match: match },
    {
      $group: {
        _id: { $toUpper: { $trim: { input: { $ifNull: ["$fits.model_code", ""] } } } },
        count: { $sum: 1 },
        year_from: { $min: "$fits.year_from" },
        year_to: { $max: "$fits.year_to" },
      },
    },
    { $sort: { count: -1, _id: 1 } },
  ];
}

const yearOf = (rows, field, pick) => {
  const years = rows.map((r) => r[field]).filter(Boolean);
  return years.length ? pick(...years) : null;
};

/** Live counts, prices, years and model codes behind one listing page. */
async function getListingFacts(tenantId, { make, model, category }) {
  const match = {
    ...publicProductFilter(tenantId),
    ...(category && { categories: new mongoose.Types.ObjectId(category) }),
    ...buildFitmentFilter({ make, model }),
  };
  const [result] = await Product.aggregate([
    { $match: match },
    { $facet: { totals: [TOTALS_STAGE], ...(make && { series: fitmentStages({ make, model }) }) } },
  ]);
  const series = result?.series ?? [];
  const { _id, ...totals } = result?.totals[0] ?? { count: 0, price_min: null, price_max: null, genuine: 0, aftermarket: 0, used: 0 };
  return {
    ...totals,
    year_from: yearOf(series, "year_from", Math.min),
    year_to: yearOf(series, "year_to", Math.max),
    series: series.map((s) => s._id).filter(Boolean).slice(0, LISTING_FACTS_MAX_SERIES),
  };
}

module.exports = { listVehicleCategories, getListingFacts };
