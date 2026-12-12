// controllers/ebay.account-deletion.http.test.js
// GET challenge and POST notice through the real app and routes. Mongo.

const test = require("node:test");
const { before, after } = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const mongoose = require("mongoose");
const config = require("../config");
const app = require("../app");
const { fixtureId } = require("../testUtils/fixtureTenants");
const Order = require("../models/Order");

const { publicKey, privateKey } = crypto.generateKeyPairSync("ec", { namedCurve: "prime256v1" });
const KID = `http-kid-${crypto.randomUUID()}`;
const ENDPOINT = "https://api.example.test/api/v1/ebay/account-deletion";
const TOKEN = "verification_token_for_tests_0123456789";

const realFetch = global.fetch;
const saved = { ...config.ebay };
let server;
let base;

before(async () => {
  await mongoose.connect(config.mongoUri);
  server = app.listen(0, "127.0.0.1");
  await new Promise((r) => server.once("listening", r));
  base = `http://127.0.0.1:${server.address().port}/api/v1/ebay/account-deletion`;
  Object.assign(config.ebay, { clientId: "c", clientSecret: "s", deletionEndpoint: ENDPOINT, deletionVerificationToken: TOKEN });
  // eBay's token and key endpoints are faked; calls to this app go through.
  global.fetch = async (url, opts) => {
    const u = String(url);
    const json = (body) => ({ ok: true, status: 200, json: async () => body, text: async () => "" });
    if (u.includes("/identity/v1/oauth2/token")) return json({ access_token: "t", expires_in: 7200 });
    if (u.endsWith(`/public_key/${KID}`)) return json({ key: publicKey.export({ type: "spki", format: "pem" }), digest: "SHA1" });
    return realFetch(url, opts);
  };
});

after(async () => {
  global.fetch = realFetch;
  Object.assign(config.ebay, saved);
  await new Promise((r) => server.close(r));
  await mongoose.disconnect();
});

const post = (body, signature) =>
  fetch(base, { method: "POST", headers: { "Content-Type": "application/json", "X-EBAY-SIGNATURE": signature }, body });

const sign = (body) =>
  Buffer.from(
    JSON.stringify({ alg: "ECDSA", kid: KID, digest: "SHA1", signature: crypto.sign("sha1", Buffer.from(body), privateKey).toString("base64") }),
  ).toString("base64");

test("GET answers eBay's challenge against the configured endpoint", async () => {
  const res = await fetch(`${base}?challenge_code=xyz`);
  assert.equal(res.status, 200);
  const expected = crypto.createHash("sha256").update(`xyz${TOKEN}${ENDPOINT}`).digest("hex");
  assert.deepEqual(await res.json(), { challengeResponse: expected });
  assert.equal((await fetch(base)).status, 400, "no challenge_code");
});

test("POST rejects a bad signature with 412 and scrubs on a good one", async () => {
  const username = `http-buyer-${crypto.randomUUID()}`;
  const { insertedId } = await Order.collection.insertOne({
    tenant_id: fixtureId(),
    order_number: 1,
    invoice_number: 1,
    channel: "ebay",
    external_buyer_username: username,
    customer: { name: "Jane Buyer", email: "jane@example.com", phone: "0400000000" },
    shipping_address: { address: "1 Main St", suburb: "Carlton", state: "VIC", postcode: "3053" },
  });
  const body = JSON.stringify({
    metadata: { topic: "MARKETPLACE_ACCOUNT_DELETION", schemaVersion: "1.0" },
    notification: { notificationId: "n1", data: { username, userId: "u1", eiasToken: "e1" } },
  });

  assert.equal((await post(body, sign(`${body}x`))).status, 412, "signature over other bytes");
  assert.equal((await Order.collection.findOne({ _id: insertedId })).customer.name, "Jane Buyer");

  assert.equal((await post(body, sign(body))).status, 204);
  // The scrub runs after the ack, so give it a moment.
  let order;
  for (let i = 0; i < 20; i++) {
    order = await Order.collection.findOne({ _id: insertedId });
    if (order.customer.name !== "Jane Buyer") break;
    await new Promise((r) => setTimeout(r, 50));
  }
  assert.equal(order.customer.name, "Deleted eBay user");
  assert.equal(order.shipping_address.address, "Removed");
});

test("unconfigured endpoint says so instead of pretending to work", async () => {
  const { deletionEndpoint } = config.ebay;
  config.ebay.deletionEndpoint = null;
  try {
    assert.equal((await fetch(`${base}?challenge_code=xyz`)).status, 404);
  } finally {
    config.ebay.deletionEndpoint = deletionEndpoint;
  }
});
