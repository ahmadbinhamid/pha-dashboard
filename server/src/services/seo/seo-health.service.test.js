// services/seo/seo-health.service.test.js
// Health checks find duplicate titles, thin text and logged 404s. Mongo.

const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const config = require("../../config");
const { fixtureId } = require("../../testUtils/fixtureTenants");
const Product = require("../../models/Product");
const NotFoundHit = require("../../models/NotFoundHit");
const redirectService = require("./redirect.service");
const { getSeoHealth } = require("./seo-health.service");

const TENANT = fixtureId();
const live = { tenant_id: TENANT, is_published_online: true, status: "active" };

test.before(() => mongoose.connect(config.mongoUri));
test.after(async () => {
  await Product.deleteMany({ tenant_id: TENANT });
  await NotFoundHit.deleteMany({ tenant_id: TENANT });
  await mongoose.disconnect();
});

const issue = (report, key) => report.issues.find((i) => i.key === key);

test("flags duplicate titles, thin text and automatic-only products", async () => {
  await Product.create([
    { ...live, title: "Front Brake Pads", slug: "fbp-1", description: "Short." },
    { ...live, title: "front brake pads ", slug: "fbp-2", description: "" },
    { ...live, title: "Hidden draft", slug: "hd", status: "draft", description: "" },
  ]);
  const report = await getSeoHealth(TENANT);
  assert.equal(report.products, 2);
  assert.equal(issue(report, "duplicate_titles").count, 2);
  assert.equal(issue(report, "thin_products").count, 1);
  assert.equal(issue(report, "automatic_text_only").count, 1);
});

test("a 404 is logged once per path, bot probes are ignored, a redirect clears it", async () => {
  await redirectService.resolveRedirect(TENANT, "/Old-Brakes/");
  await redirectService.resolveRedirect(TENANT, "/old-brakes");
  await redirectService.resolveRedirect(TENANT, "/wp-login.php");
  const hits = await NotFoundHit.find({ tenant_id: TENANT }).lean();
  assert.deepEqual(hits.map((h) => [h.path, h.hits]), [["/old-brakes", 2]]);

  await redirectService.createRedirect(TENANT, { from_path: "/old-brakes", to_path: "/shop" });
  assert.equal(await NotFoundHit.countDocuments({ tenant_id: TENANT }), 0);
});
