// services/seo/product-twin.service.test.js

const test = require("node:test");
const { before, after } = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const mongoose = require("mongoose");
const config = require("../../config");
const { fixtureId } = require("../../testUtils/fixtureTenants");
const Product = require("../../models/Product");
const Inventory = require("../../models/Inventory");
require("../../models/Attachment");
const { PRODUCT_STATUS } = require("../../constants/product.constants");
const { leadSlugsByTitle, canonicalTwinSlug } = require("./product-twin.service");
const { listSitemapProducts } = require("./catalog-seo.service");

before(() => mongoose.connect(config.mongoUri));
after(() => mongoose.disconnect());

async function part(tenantId, title, { stock = 1, ...extra } = {}) {
  const doc = await Product.create({
    tenant_id: tenantId,
    title,
    slug: `${title.toLowerCase().replace(/\W+/g, "-")}-${crypto.randomUUID().slice(0, 8)}`,
    is_published_online: true,
    status: PRODUCT_STATUS.ACTIVE,
    ...extra,
  });
  await Inventory.create({ tenant_id: tenantId, product: doc._id, variant: null, location: new mongoose.Types.ObjectId(), stock_count: stock });
  return doc;
}

test("a one-off part has no main copy to point at", async () => {
  const tenantId = fixtureId();
  const only = await part(tenantId, "Hilux Left Guard");
  assert.equal(await canonicalTwinSlug(tenantId, only), null);
});

test("twins point at the oldest stocked copy, which points nowhere", async () => {
  const tenantId = fixtureId();
  const sold = await part(tenantId, "L494 Right Guard", { stock: 0 });
  const lead = await part(tenantId, "L494 Right Guard");
  const later = await part(tenantId, "L494 Right Guard");
  await part(tenantId, "L494 Right Guard", { is_published_online: false });

  assert.equal(await canonicalTwinSlug(tenantId, sold), lead.slug, "a sold copy never leads while another is in stock");
  assert.equal(await canonicalTwinSlug(tenantId, later), lead.slug);
  assert.equal(await canonicalTwinSlug(tenantId, lead), null);
});

test("when every twin has sold, the oldest leads", async () => {
  const tenantId = fixtureId();
  const first = await part(tenantId, "Pajero Grille", { stock: 0 });
  await part(tenantId, "Pajero Grille", { stock: 0 });
  assert.deepEqual([...(await leadSlugsByTitle(tenantId, ["Pajero Grille", "Unknown"])).entries()], [["Pajero Grille", first.slug]]);
});

test("the sitemap lists one copy per title", async () => {
  const tenantId = fixtureId();
  const lead = await part(tenantId, "Evoque Tow Cover");
  await part(tenantId, "Evoque Tow Cover");
  const single = await part(tenantId, "Evoque Bezel");
  assert.deepEqual((await listSitemapProducts(tenantId, 1)).map((p) => p.slug).sort(), [lead.slug, single.slug].sort());
});
