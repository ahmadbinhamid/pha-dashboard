// services/ebay/ebay.catalog.service.test.js
// Guards: sandbox tenants hit the sandbox Metadata API; cache keyed per env.

const test = require("node:test");
const { mock } = require("node:test");
const assert = require("node:assert/strict");

// Patch before requiring the service so its destructured import gets the mock.
const ebayApiService = require("./ebay.api.service");
mock.method(ebayApiService, "getAccessToken", async (settings) => `fake-token-${settings.tenant_id}`);

const { getConditionPolicies } = require("./ebay.catalog.service");

const originalFetch = global.fetch;
test.after(() => {
  global.fetch = originalFetch;
});

function conditionPolicyResponse(categoryId) {
  return {
    ok: true,
    json: async () => ({
      itemConditionPolicies: [{ categoryId, conditionRequired: true, itemConditions: [{ conditionId: "1000" }] }],
    }),
  };
}

test("getConditionPolicies: settings.sandbox = true hits the SANDBOX metadata host", async () => {
  const calls = [];
  global.fetch = async (url) => {
    calls.push(String(url));
    return conditionPolicyResponse("11111");
  };

  await getConditionPolicies("11111", {
    tenant_id: `tenant-sandbox-${Date.now()}`,
    sandbox: true,
    marketplace_id: "EBAY_AU",
  });

  assert.equal(calls.length, 1);
  assert.match(calls[0], /^https:\/\/api\.sandbox\.ebay\.com\//, "must hit the sandbox host, not production");
});

test("getConditionPolicies: settings.sandbox = false hits the PRODUCTION metadata host", async () => {
  const calls = [];
  global.fetch = async (url) => {
    calls.push(String(url));
    return conditionPolicyResponse("22222");
  };

  await getConditionPolicies("22222", {
    tenant_id: `tenant-prod-${Date.now()}`,
    sandbox: false,
    marketplace_id: "EBAY_AU",
  });

  assert.equal(calls.length, 1);
  assert.match(calls[0], /^https:\/\/api\.ebay\.com\//, "must hit the production host, not sandbox");
  assert.doesNotMatch(calls[0], /sandbox/);
});

test("getConditionPolicies: the cache never serves a sandbox tenant's result to a production tenant", async () => {
  const sandboxTenantId = `tenant-cache-sandbox-${Date.now()}`;
  const prodTenantId = `tenant-cache-prod-${Date.now()}`;
  const categoryId = "33333";
  const calls = [];
  global.fetch = async (url) => {
    calls.push(String(url));
    return conditionPolicyResponse(categoryId);
  };

  // Same categoryId, same marketplace, DIFFERENT tenant + environment.
  await getConditionPolicies(categoryId, { tenant_id: sandboxTenantId, sandbox: true, marketplace_id: "EBAY_AU" });
  await getConditionPolicies(categoryId, { tenant_id: prodTenantId, sandbox: false, marketplace_id: "EBAY_AU" });

  // A collapsed cache key would skip the network on the second call.
  assert.equal(calls.length, 2, "a distinct tenant+environment must never be served from another's cache entry");
  assert.match(calls[0], /^https:\/\/api\.sandbox\.ebay\.com\//);
  assert.match(calls[1], /^https:\/\/api\.ebay\.com\//);

  // Same tenant again must hit its own cache, proving caching still works.
  await getConditionPolicies(categoryId, { tenant_id: sandboxTenantId, sandbox: true, marketplace_id: "EBAY_AU" });
  assert.equal(calls.length, 2, "a repeat call for the same tenant+environment+category must be served from cache");
});
