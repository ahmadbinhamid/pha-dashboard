// services/seo/catalog-seo.service.test.js
// Vehicle landing pages: distinct published parts per make/model. Mongo.

const test = require("node:test");
const { before, after } = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const mongoose = require("mongoose");
const config = require("../../config");
const { fixtureId } = require("../../testUtils/fixtureTenants");
const Product = require("../../models/Product");
const { PRODUCT_STATUS } = require("../../constants/product.constants");
const { listVehicleLandings } = require("./catalog-seo.service");

before(() => mongoose.connect(config.mongoUri));
after(() => mongoose.disconnect());

const product = (tenantId, extra) => {
  const suffix = crypto.randomUUID();
  return Product.create({
    tenant_id: tenantId,
    title: `Fit ${suffix}`,
    slug: `fit-${suffix}`,
    is_published_online: true,
    status: PRODUCT_STATUS.ACTIVE,
    ...extra,
  });
};

const hilux = { make: "Toyota", model: "Hilux", year_from: 2015, year_to: 2020 };

test("counts each published part once per make and model, across fitments", async () => {
  const tenantId = fixtureId();
  // Same model twice on one part must still count it once.
  await product(tenantId, { vehicle: hilux, additional_fitments: [{ ...hilux, year_from: 2021, year_to: 2024 }] });
  await product(tenantId, { vehicle: { make: " toyota ", model: "hilux" } });
  await product(tenantId, { vehicle: { make: "Toyota", model: "Corolla" }, additional_fitments: [hilux] });
  await product(tenantId, { vehicle: { make: "Toyota", model: "Corolla" } });
  await product(tenantId, { vehicle: hilux, is_published_online: false });

  const [toyota, ...rest] = await listVehicleLandings(tenantId);
  assert.equal(rest.length, 0);
  assert.equal(toyota.slug, "toyota");
  assert.equal(toyota.count, 4);
  assert.deepEqual(toyota.models.map((m) => [m.slug, m.count]), [["hilux", 3]], "Corolla has 2, under the minimum");
});

test("a make below the minimum gets no page", async () => {
  const tenantId = fixtureId();
  await product(tenantId, { vehicle: { make: "Isuzu", model: "D-Max" } });
  await product(tenantId, { vehicle: { make: "Isuzu", model: "D-Max" } });
  assert.deepEqual(await listVehicleLandings(tenantId), []);
});

test("the commonest spelling names a page, whatever order parts were added", async () => {
  const tenantId = fixtureId();
  await product(tenantId, { vehicle: { make: "LAND ROVER", model: "VOGUE" } });
  await product(tenantId, { vehicle: { make: "Land Rover", model: "Vogue " } });
  await product(tenantId, { vehicle: { make: "Land Rover", model: "Vogue" } });
  const [make] = await listVehicleLandings(tenantId);
  assert.deepEqual([make.make, make.count], ["Land Rover", 3]);
  assert.deepEqual(make.models, [{ model: "Vogue", slug: "vogue", count: 3 }]);
});

test("equal counts sharing a URL always pick the same spelling", async () => {
  const tenantId = fixtureId();
  for (const model of ["Land-Cruiser", "Land Cruiser"]) {
    for (let i = 0; i < 3; i += 1) await product(tenantId, { vehicle: { make: "Toyota", model } });
  }
  const [toyota] = await listVehicleLandings(tenantId);
  assert.deepEqual(toyota.models.map((m) => m.model), ["Land Cruiser"]);
});
