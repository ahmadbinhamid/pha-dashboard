// services/seo/seo-suggestions.test.js
// Built-in SEO text reads right with and without a store address.

const test = require("node:test");
const assert = require("node:assert/strict");
const { buildSeoSuggestions, localityFrom } = require("./seo-suggestions");

test("locality comes from an Australian street address", () => {
  assert.equal(localityFrom("34 Killara Rd, Campbellfield VIC 3061"), "Campbellfield VIC");
  assert.equal(localityFrom("1 George St, Sydney nsw 2000"), "Sydney NSW");
  assert.equal(localityFrom("Unit 4, somewhere overseas"), "");
  assert.equal(localityFrom(null), "");
});

test("titles follow the store's template and copy names the locality", () => {
  const s = buildSeoSuggestions({ siteName: "Parts Hub", titleTemplate: "%s | Parts Hub", address: "34 Killara Rd, Campbellfield VIC 3061" });
  assert.equal(s.page_meta.shop.meta_title, "Shop All Car Parts | Parts Hub");
  assert.match(s.default_description, /from Campbellfield VIC\.$/);
  assert.equal(s.meta_templates.category.meta_title, "{name}: Genuine & Aftermarket Car Parts | Parts Hub");
});

test("no address and no template still give clean text", () => {
  const s = buildSeoSuggestions({ siteName: "Shop", titleTemplate: "%s", address: "" });
  assert.equal(s.page_meta.about.meta_title, "About Us | Shop");
  assert.doesNotMatch(s.default_description, /from\s*\./);
  for (const meta of Object.values(s.page_meta)) assert.ok(meta.meta_description.length <= 320);
});
