// services/google/google.merchant.api.circuitbreaker.test.js
// Merchant API 503 trips the breaker, 400 doesn't (sync path). Needs Mongo.

const test = require("node:test");
const { mock, before, after } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const { fixtureId } = require("../../testUtils/fixtureTenants");
const crypto = require("node:crypto");
const config = require("../../config");

require("../../models/index");
const Product = require("../../models/Product");
const Attachment = require("../../models/Attachment");
const Location = require("../../models/Location");
const Inventory = require("../../models/Inventory");
const Domain = require("../../models/Domain");
const MarketplaceListing = require("../../models/MarketplaceListing");
const ChannelConnection = require("../../models/ChannelConnection");
const { encrypt, packCiphertext } = require("../../utils/crypto/tokenCipher");
const { DOMAIN_STATUS } = require("../../constants/domain.constants");
const registry = require("../marketplace/registry");
const googleAdapter = require("../marketplace/adapters/google.adapter");
registry.register(googleAdapter);
const marketplaceSync = require("../marketplace/sync.service");

function jsonResponse(status, body) {
  return { ok: status >= 200 && status < 300, status, json: async () => body, text: async () => JSON.stringify(body) };
}

// Zero-photo products are 400-rejected, so use an https photo (env is http).
let originalUploadsUrl;
before(() => {
  originalUploadsUrl = config.uploads.url;
  config.uploads.url = "https://cdn.example.com";
});
after(() => {
  config.uploads.url = originalUploadsUrl;
});

async function makeFixture() {
  const suffix = crypto.randomUUID();
  const tenantId = fixtureId();

  await Domain.create({
    tenant_id: tenantId,
    hostname: `cb-${suffix}.example.com`,
    status: DOMAIN_STATUS.ACTIVE,
    is_default: true,
    verification_token: crypto.randomUUID(),
  });

  const attachment = await Attachment.create({
    tenant_id: tenantId,
    uid: `cb-photo-${suffix}`,
    file_name: `cb-photo-${suffix}.jpg`,
    type: "image",
  });

  const product = await Product.create({
    tenant_id: tenantId,
    title: `CB test ${suffix}`,
    slug: `cb-test-${suffix}`,
    sku: `CB-${suffix}`,
    status: "active",
    stock_control: true,
    attachments: [attachment._id],
  });
  const location = await Location.create({ tenant_id: tenantId, name: `Loc ${suffix}` });
  await Inventory.create({ tenant_id: tenantId, product: product._id, variant: null, location: location._id, stock_count: 2 });

  const listing = await MarketplaceListing.create({
    tenant_id: tenantId,
    product: product._id,
    variant: null,
    platform: "google",
    state: "active",
    feed_label: "AU",
    content_language: "en",
  });

  const encAccess = encrypt("fake-access-token");
  const encRefresh = encrypt("fake-refresh-token");
  await ChannelConnection.collection.insertOne({
    tenant_id: tenantId,
    platform: "google",
    status: "connected",
    access_token_ct: packCiphertext(encAccess),
    refresh_token_ct: packCiphertext(encRefresh),
    token_expires_at: new Date(Date.now() + 3600_000),
    merchant_id: "merchant123",
    data_source_id: "ds1",
    feed_label: "AU",
    content_language: "en",
    target_country: "AU",
    consecutive_failures: 0,
    created_at: new Date(),
    updated_at: new Date(),
  });

  return { tenantId, listing };
}

test("a 503 from the Merchant API increments consecutive_failures on ChannelConnection", async (t) => {
  await mongoose.connect(config.mongoUri);
  t.after(() => mongoose.disconnect());

  mock.method(global, "fetch", async () => jsonResponse(503, { error: { message: "backend unavailable" } }));

  const { tenantId, listing } = await makeFixture();

  await assert.rejects(() => marketplaceSync.syncListing(listing._id.toString(), null));

  const conn = await ChannelConnection.findOne({ tenant_id: tenantId }).lean();
  assert.equal(conn.consecutive_failures, 1);
});

test("a 400 item-validation error from the Merchant API does NOT increment consecutive_failures", async (t) => {
  await mongoose.connect(config.mongoUri);
  t.after(() => mongoose.disconnect());

  mock.method(global, "fetch", async () => jsonResponse(400, { error: { message: "invalid googleProductCategory" } }));

  const { tenantId, listing } = await makeFixture();

  await assert.rejects(() => marketplaceSync.syncListing(listing._id.toString(), null));

  const conn = await ChannelConnection.findOne({ tenant_id: tenantId }).lean();
  assert.equal(conn.consecutive_failures, 0, "a 400-level item validation error must never trip the breaker");
});
