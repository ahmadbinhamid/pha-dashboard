// utils/rateLimitStore.test.js
// Two API instances share one count through Redis. Needs Redis.

const test = require("node:test");
const { after } = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const express = require("express");
const { rateLimit } = require("express-rate-limit");
const { redisStore, closeRateLimitStore } = require("./rateLimitStore");

after(() => closeRateLimitStore());

// Each app is its own limiter, as on two servers; only Redis is shared.
async function startInstance(name) {
  const app = express();
  app.get("/", rateLimit({ windowMs: 60_000, max: 2, store: redisStore(name), passOnStoreError: true }), (_req, res) => res.send("ok"));
  const server = app.listen(0, "127.0.0.1");
  await new Promise((r) => server.once("listening", r));
  return { url: `http://127.0.0.1:${server.address().port}/`, close: () => new Promise((r) => server.close(r)) };
}

test("a client over the limit on one instance is refused by the other", async () => {
  const name = `test-${crypto.randomUUID()}`;
  const [a, b] = await Promise.all([startInstance(name), startInstance(name)]);
  try {
    const statuses = [];
    for (const { url } of [a, b, a, b]) statuses.push((await fetch(url)).status);
    assert.deepEqual(statuses, [200, 200, 429, 429]);
  } finally {
    await Promise.all([a.close(), b.close()]);
  }
});
