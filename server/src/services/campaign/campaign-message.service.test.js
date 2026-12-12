// services/campaign/campaign-message.service.test.js
// Batch claims survive retries: nobody is mailed or counted twice.

const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const config = require("../../config");
const { fixtureId } = require("../../testUtils/fixtureTenants");
const CampaignMessage = require("../../models/CampaignMessage");
const messageService = require("./campaign-message.service");

const TENANT = fixtureId();
const run = { _id: fixtureId(), tenant_id: TENANT, campaign_id: fixtureId() };
const contacts = [1, 2, 3].map((n) => ({ _id: fixtureId(), email: `c${n}@example.com` }));
const gone = fixtureId();

test.before(() => mongoose.connect(config.mongoUri));
test.after(() => mongoose.disconnect());

test("a retried batch only claims what is still queued", async () => {
  const first = await messageService.claimBatch(run, contacts, [gone]);
  assert.equal(first.claimed.length, 3);
  assert.equal(first.skipped, 1);
  const ids = first.claimed.map((c) => c.message_id);
  const ok = { ok: true, providerMessageId: "1" };
  await messageService.recordResults(ids.slice(0, 2), [ok, ok]);
  await messageService.releaseClaims([ids[2]]);

  const retry = await messageService.claimBatch(run, contacts, [gone]);
  assert.deepEqual(retry.claimed.map((c) => c.email), ["c3@example.com"]);
  assert.equal(retry.skipped, 0);
  assert.equal(retry.stranded, 0);
});

test("a message left mid-send by a crash is failed, never resent", async () => {
  const again = await messageService.claimBatch(run, contacts, []);
  assert.equal(again.claimed.length, 0);
  assert.equal(again.stranded, 1);
  const stranded = await CampaignMessage.findOne({ run_id: run._id, email: "c3@example.com" }).lean();
  assert.equal(stranded.status, "failed");
});

test("final-attempt cleanup fails only what is unsettled", async () => {
  const fresh = { ...run, _id: fixtureId() };
  await messageService.claimBatch(fresh, contacts.slice(0, 1), []);
  const failed = await messageService.failUnsettled(fresh, contacts.map((c) => c._id), "crashed");
  assert.equal(failed, 3);
  assert.equal(await CampaignMessage.countDocuments({ run_id: fresh._id, status: "failed" }), 3);
});
