// services/seo/not-found.service.test.js
// Bot probes stay out of the 404 log, and a full log makes room. Mongo.

const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const config = require("../../config");
const { fixtureId } = require("../../testUtils/fixtureTenants");
const NotFoundHit = require("../../models/NotFoundHit");
const { NOT_FOUND_IGNORED, MAX_NOT_FOUND_PATHS } = require("../../constants/seo.constants");
const notFoundService = require("./not-found.service");

test.before(() => mongoose.connect(config.mongoUri));
test.after(() => mongoose.disconnect());

const pathsOf = async (tenantId) => (await NotFoundHit.find({ tenant_id: tenantId }).sort({ path: 1 }).lean()).map((h) => h.path);

const PROBES = [
  "/se/emc_se.swf", "/xmldata", "/query.idq", "/login.do", "/.ds_store", "/home.htm", "/qip",
  "/nessus345678.html", "/.env.example", "/.env", "/.git/config", "/shop/.git/head", "/wp-login.php", "/cgi-bin/test",
];
const REAL = [
  "/product/brake-pad", "/old-brakes.html", "/old-brakes.htm", "/shop/qip-filters", "/qipco-parts",
  "/pages/home.htm-guide", "/blog/what-to-do", "/product/bmw-3.0-filter", "/tornado",
];

test("the filter catches scanner paths but keeps plausible old links", () => {
  for (const p of PROBES) assert.ok(NOT_FOUND_IGNORED.test(p), `${p} should be ignored`);
  for (const p of REAL) assert.ok(!NOT_FOUND_IGNORED.test(p), `${p} should be kept`);
});

test("trimming a full log drops the stalest paths of that store only", async () => {
  const [tenant, other] = [fixtureId(), fixtureId()];
  const row = (tenant_id, path, day) => ({ tenant_id, path, hits: 1, last_hit_at: new Date(Date.now() - day * 86400000) });
  await NotFoundHit.create([row(tenant, "/a", 3), row(tenant, "/b", 1), row(tenant, "/c", 2), row(other, "/z", 9)]);
  await notFoundService.trimMisses(tenant, 2);
  assert.deepEqual(await pathsOf(tenant), ["/b", "/c"]);
  assert.deepEqual(await pathsOf(other), ["/z"]);
});

test("a new path is still logged when the log is full", async () => {
  const tenant = fixtureId();
  const old = Date.now() - 86400000;
  await NotFoundHit.insertMany(
    Array.from({ length: MAX_NOT_FOUND_PATHS }, (_, i) => ({ tenant_id: tenant, path: `/p${i}`, hits: 1, last_hit_at: new Date(old + i) })),
  );
  await notFoundService.recordMiss(tenant, "/new-dead-link");
  const paths = await pathsOf(tenant);
  assert.equal(paths.length, MAX_NOT_FOUND_PATHS);
  assert.ok(paths.includes("/new-dead-link"));
  assert.ok(!paths.includes("/p0"));
});

test("cleanup removes only probes, and only for the given store", async () => {
  const [tenant, other] = [fixtureId(), fixtureId()];
  const rows = [...PROBES, ...REAL].map((path) => ({ tenant_id: tenant, path, hits: 1 }));
  await NotFoundHit.insertMany([...rows, { tenant_id: other, path: "/qip", hits: 1 }]);
  const { matched, total } = await notFoundService.previewProbes({ tenantId: String(tenant) });
  assert.deepEqual([matched, total], [PROBES.length, rows.length]);
  assert.equal(await notFoundService.deleteProbes({ tenantId: String(tenant) }), PROBES.length);
  assert.deepEqual(await pathsOf(tenant), [...REAL].sort());
  assert.deepEqual(await pathsOf(other), ["/qip"]);
});
