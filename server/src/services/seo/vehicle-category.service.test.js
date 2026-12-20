// services/seo/vehicle-category.service.test.js
// Vehicle + category pages and the facts behind their copy. Mongo.

const test = require("node:test");
const { before, after } = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const mongoose = require("mongoose");
const config = require("../../config");
const { fixtureId } = require("../../testUtils/fixtureTenants");
const Product = require("../../models/Product");
const Category = require("../../models/Category");
const { PRODUCT_STATUS } = require("../../constants/product.constants");
const { getSitemapEntries } = require("./seo-settings.service");
const { listVehicleCategories, getListingFacts } = require("./vehicle-category.service");

before(() => mongoose.connect(config.mongoUri));
after(() => mongoose.disconnect());

const category = (tenantId, name, extra) =>
  Category.create({ tenant_id: tenantId, name, slug: name.toLowerCase(), ...extra });

const product = (tenantId, extra) => {
  const suffix = crypto.randomUUID();
  return Product.create({
    tenant_id: tenantId,
    title: `Part ${suffix}`,
    slug: `part-${suffix}`,
    is_published_online: true,
    status: PRODUCT_STATUS.ACTIVE,
    price: 100,
    ...extra,
  });
};

const times = (n, make) => Promise.all(Array.from({ length: n }, (_, i) => make(i)));
const sport = { make: "Land Rover", model: "Range Rover Sport", model_code: "L494", year_from: 2014, year_to: 2022 };
const disco = { make: "Land Rover", model: "Discovery", model_code: "L319", year_from: 2009, year_to: 2016 };
const keys = (rows) => rows.map((r) => [r.make_slug, r.model_slug, r.category_slug, r.count].join("/")).sort();

test("lists make and model category pages with enough distinct parts", async () => {
  const tenantId = fixtureId();
  const [lights, brakes, hidden] = await Promise.all([
    category(tenantId, "Headlights"),
    category(tenantId, "Brakes"),
    category(tenantId, "Hidden", { seo: { noindex: true } }),
  ]);
  // Two year ranges of one model on a part still count that part once.
  await times(3, () => product(tenantId, { vehicle: sport, additional_fitments: [{ ...sport, year_from: 2005 }], categories: [lights._id, hidden._id] }));
  await times(2, () => product(tenantId, { vehicle: disco, categories: [lights._id] }));
  await times(2, () => product(tenantId, { vehicle: sport, categories: [brakes._id] }));
  await product(tenantId, { vehicle: sport, categories: [brakes._id], is_published_online: false });

  const rows = await listVehicleCategories(tenantId);
  assert.deepEqual(keys(rows), ["land-rover//headlights/5", "land-rover/range-rover-sport/headlights/3"]);
  assert.equal(rows[0].category_id, String(lights._id));
});

test("skips pages that would repeat the vehicle's or the model's own page", async () => {
  const tenantId = fixtureId();
  const [lights, brakes] = await Promise.all([category(tenantId, "Headlights"), category(tenantId, "Brakes")]);
  // Every Tesla part is a headlight, so its headlights page adds nothing.
  await times(3, () => product(tenantId, { vehicle: { make: "Tesla", model: "Model 3" }, categories: [lights._id] }));
  // All Jeep brakes fit one model, so only that model gets the page.
  await times(3, () => product(tenantId, { vehicle: { make: "Jeep", model: "Wrangler" }, categories: [brakes._id] }));
  await product(tenantId, { vehicle: { make: "Jeep", model: "Wrangler" }, categories: [lights._id] });

  assert.deepEqual(keys(await listVehicleCategories(tenantId)), ["jeep/wrangler/brakes/3"]);
});

test("facts cover only the matching published parts and fitments", async () => {
  const tenantId = fixtureId();
  const lights = await category(tenantId, "Headlights");
  const base = { vehicle: sport, categories: [lights._id] };
  await product(tenantId, { ...base, price: 450, authenticity: "Genuine" });
  await product(tenantId, { ...base, price: 0, authenticity: "Aftermarket", condition: "USED" });
  await product(tenantId, { ...base, vehicle: disco, additional_fitments: [{ ...sport, model_code: " l320 ", year_from: 2005, year_to: 2013 }], price: 900 });
  await product(tenantId, { ...base, vehicle: disco, price: 5 });
  await product(tenantId, { ...base, price: 1, is_published_online: false });

  const facts = await getListingFacts(tenantId, { make: "land rover", model: "Range Rover Sport", category: String(lights._id) });
  assert.deepEqual(facts, {
    count: 3, price_min: 450, price_max: 900, genuine: 1, aftermarket: 1, used: 1, year_from: 2005, year_to: 2022, series: ["L494", "L320"],
  });
  assert.equal((await getListingFacts(tenantId, { category: String(lights._id) })).count, 4);
  assert.equal((await getListingFacts(tenantId, { make: "Nobody" })).count, 0);
});

test("the sitemap leaves out empty categories and other stores' pages", async () => {
  const [tenantId, otherId] = [fixtureId(), fixtureId()];
  const [lights] = await Promise.all([category(tenantId, "Headlights"), category(tenantId, "Empty")]);
  await times(3, () => product(tenantId, { vehicle: sport, categories: [lights._id] }));
  await product(tenantId, { vehicle: sport });

  const entries = await getSitemapEntries(tenantId);
  assert.deepEqual(entries.categories.map((c) => c.slug), ["headlights"]);
  assert.deepEqual(keys(entries.vehicle_categories), ["land-rover/range-rover-sport/headlights/3"]);
  assert.deepEqual((await getSitemapEntries(otherId)).vehicle_categories, []);
});
