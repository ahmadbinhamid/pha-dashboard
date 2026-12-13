// services/push.service.test.js
// Device ownership, dead-device cleanup and retry rules. Needs Mongo.

const test = require("node:test");
const { before, after } = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const mongoose = require("mongoose");
const webpush = require("web-push");
const config = require("../config");
const PushSubscription = require("../models/PushSubscription");
const pushService = require("./push.service");
const v = require("../validators/push.validation");

const keys = { p256dh: "p256", auth: "auth" };
const endpointFor = () => `https://fcm.googleapis.com/fcm/send/test-${crypto.randomUUID()}`;
const alert = { title: "Order paid", body: "x", url: "/orders/1", tag: "t" };

before(async () => {
  await mongoose.connect(config.mongoUri);
  await PushSubscription.init();
});
after(() => mongoose.disconnect());

async function device(t, userId = new mongoose.Types.ObjectId()) {
  const endpoint = endpointFor();
  t.after(() => PushSubscription.deleteMany({ endpoint }));
  await pushService.registerDevice(userId, { endpoint, keys });
  return { userId, endpoint, row: await PushSubscription.findOne({ endpoint }).lean() };
}

const send = (row) => pushService.processPushJob({ data: { subscriptionId: String(row._id), payload: alert } });

test("a shared browser belongs to whoever registered it last", async (t) => {
  const { endpoint } = await device(t);
  const next = new mongoose.Types.ObjectId();
  await pushService.registerDevice(next, { endpoint, keys });
  const rows = await PushSubscription.find({ endpoint }).lean();
  assert.deepEqual(rows.map((r) => String(r.user_id)), [String(next)]);
});

test("nobody can remove another user's device", async (t) => {
  const { endpoint, userId } = await device(t);
  await pushService.removeDevice(new mongoose.Types.ObjectId(), endpoint);
  assert.equal(await PushSubscription.countDocuments({ endpoint }), 1);
  await pushService.removeDevice(userId, endpoint);
  assert.equal(await PushSubscription.countDocuments({ endpoint }), 0);
});

test("an expired device is deleted, a busy service is retried, a refusal isn't", async (t) => {
  const { row } = await device(t);
  let statusCode = 503;
  t.mock.method(webpush, "sendNotification", async () => {
    throw Object.assign(new Error("push failed"), { statusCode });
  });
  await assert.rejects(send(row));
  statusCode = 403;
  assert.deepEqual(await send(row), { rejected: true });
  assert.ok(await PushSubscription.exists({ _id: row._id }));
  statusCode = 410;
  assert.deepEqual(await send(row), { removed: true });
  assert.equal(await PushSubscription.exists({ _id: row._id }), null);
  assert.deepEqual(await send(row), { skipped: true });
});

test("only known push services are accepted as endpoints", () => {
  const ok = (endpoint) => !v.removeDevice.body.validate({ endpoint }).error;
  assert.ok(ok(endpointFor()));
  assert.ok(ok("https://web.push.apple.com/abc"));
  assert.ok(!ok("https://localhost:7000/x"));
  assert.ok(!ok("https://evilfcm.googleapis.com.attacker.test/x"));
  assert.ok(!ok("https://notpush.apple.com.evil.test/x"));
  assert.ok(!ok("http://fcm.googleapis.com/x"));
});
