// services/seo/seo-settings.service.test.js
// Page meta overrides round-trip for every built-in storefront page. Mongo.

const test = require("node:test");
const { before, after } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const config = require("../../config");
const { fixtureId } = require("../../testUtils/fixtureTenants");
const { PAGE_META_KEYS } = require("../../constants/seo.constants");
const v = require("../../validators/seo.validation");
const { getSeoSettings, updateSeoSettings } = require("./seo-settings.service");

before(() => mongoose.connect(config.mongoUri));
after(() => mongoose.disconnect());

const metaFor = (key) => ({ meta_title: `${key} title`, meta_description: `${key} description` });

test("every page key validates, saves and reads back", async () => {
  const tenantId = fixtureId();
  const page_meta = Object.fromEntries(PAGE_META_KEYS.map((k) => [k, metaFor(k)]));
  const { error } = v.updateSettings.body.validate({ page_meta });
  assert.equal(error, undefined);

  await updateSeoSettings(tenantId, { page_meta });
  const saved = await getSeoSettings(tenantId);
  for (const key of PAGE_META_KEYS) assert.deepEqual(saved.page_meta[key], metaFor(key), key);
});

test("unsaved tenants read blank meta for the new page keys", async () => {
  const settings = await getSeoSettings(fixtureId());
  for (const key of ["parts", "about", "contact", "returns_policy", "shipping_policy"]) {
    assert.deepEqual(settings.page_meta[key], { meta_title: "", meta_description: "" }, key);
  }
});
