// services/ebay/ebay.account-deletion.service.test.js
// Deletion notices: eBay ECDSA signature check and buyer scrub. Mongo.

const test = require("node:test");
const { before, after } = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const mongoose = require("mongoose");
const config = require("../../config");
const { fixtureId } = require("../../testUtils/fixtureTenants");
const Order = require("../../models/Order");
const { verifyNotificationSignature, verifyChallenge } = require("./ebay.webhook.service");
const { handleDeletionNotification } = require("./ebay.account-deletion.service");

const { publicKey, privateKey } = crypto.generateKeyPairSync("ec", { namedCurve: "prime256v1" });
// eBay serves the PEM body on a single line.
const ONE_LINE_PEM = publicKey.export({ type: "spki", format: "pem" }).replace(/\n/g, "");
const KID = `test-kid-${crypto.randomUUID()}`;

const realFetch = global.fetch;
const savedCreds = { ...config.ebay };

before(async () => {
  await mongoose.connect(config.mongoUri);
  config.ebay.clientId = "test-client";
  config.ebay.clientSecret = "test-secret";
  // Stands in for eBay's token and public key endpoints.
  global.fetch = async (url) => {
    const json = (body, status = 200) => ({ ok: status < 400, status, json: async () => body, text: async () => "" });
    if (String(url).includes("/identity/v1/oauth2/token")) return json({ access_token: "t", expires_in: 7200 });
    if (String(url).endsWith(`/public_key/${KID}`)) return json({ key: ONE_LINE_PEM, algorithm: "ECDSA", digest: "SHA1" });
    return json({}, 404);
  };
});

after(async () => {
  global.fetch = realFetch;
  Object.assign(config.ebay, savedCreds);
  await mongoose.disconnect();
});

const signed = (rawBody, kid = KID) => {
  const signature = crypto.sign("sha1", rawBody, privateKey).toString("base64");
  return Buffer.from(JSON.stringify({ alg: "ECDSA", kid, signature, digest: "SHA1" })).toString("base64");
};

test("accepts eBay's signature and rejects tampered, unknown or missing ones", async () => {
  const body = Buffer.from(JSON.stringify({ metadata: { topic: "MARKETPLACE_ACCOUNT_DELETION" } }));
  assert.equal(await verifyNotificationSignature(body, signed(body)), true);
  assert.equal(await verifyNotificationSignature(Buffer.from(`${body} `), signed(body)), false, "tampered body");
  assert.equal(await verifyNotificationSignature(body, signed(body, "unknown-kid")), false, "unknown key");
  assert.equal(await verifyNotificationSignature(body, "not-base64-json"), false, "garbage header");
  assert.equal(await verifyNotificationSignature(body, undefined), false, "no header");
});

test("challenge hash is sha256(code + token + endpoint), as eBay documents", () => {
  const expected = crypto.createHash("sha256").update("abcTOKENhttps://api.example/x").digest("hex");
  assert.equal(verifyChallenge("abc", "https://api.example/x", "TOKEN"), expected);
});

// Raw insert: the scrub only cares about these fields.
let seq = 0;
const ebayOrder = (tenantId, username, extra = {}) =>
  Order.collection.insertOne({
    tenant_id: tenantId,
    order_number: ++seq,
    invoice_number: seq,
    channel: "ebay",
    external_buyer_username: username,
    external_raw_payload: { buyer: { username } },
    customer: { name: "Jane Buyer", email: "jane@example.com", phone: "0400000000" },
    shipping_address: { address: "1 Main St", suburb: "Carlton", state: "VIC", postcode: "3053" },
    total: 1000,
    ...extra,
  });

test("scrubs the named buyer on every tenant, leaves others and totals alone", async () => {
  const username = `buyer-${crypto.randomUUID()}`;
  const other = `buyer-${crypto.randomUUID()}`;
  const [a, b] = [fixtureId(), fixtureId()];
  const { insertedId: id1 } = await ebayOrder(a, username);
  const { insertedId: id2 } = await ebayOrder(b, username, { shipping_address: null });
  const { insertedId: id3 } = await ebayOrder(a, other);

  const notice = { metadata: { topic: "MARKETPLACE_ACCOUNT_DELETION" }, notification: { data: { username } } };
  assert.equal(await handleDeletionNotification(notice), 2);

  const [o1, o2, o3] = await Promise.all([id1, id2, id3].map((_id) => Order.collection.findOne({ _id })));
  assert.equal(o1.customer.name, "Deleted eBay user");
  assert.equal(o1.customer.email, null);
  assert.equal(o1.customer.phone, null);
  assert.deepEqual([o1.shipping_address.address, o1.shipping_address.suburb, o1.shipping_address.postcode], ["Removed", "Removed", "0000"]);
  assert.equal(o1.shipping_address.state, "VIC", "state kept for GST records");
  assert.equal(o1.external_buyer_username, null);
  assert.equal(o1.external_raw_payload, null);
  assert.equal(o1.total, 1000);
  assert.equal(o2.customer.name, "Deleted eBay user", "null address doesn't block the scrub");
  assert.equal(o3.customer.name, "Jane Buyer", "other buyers untouched");
});

test("ignores other topics and notices without a username", async () => {
  assert.equal(await handleDeletionNotification({ metadata: { topic: "ORDER.LINE_ITEMS_CREATED" } }), 0);
  assert.equal(await handleDeletionNotification({ metadata: { topic: "MARKETPLACE_ACCOUNT_DELETION" } }), 0);
});
