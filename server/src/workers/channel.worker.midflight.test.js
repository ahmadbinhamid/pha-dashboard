// workers/channel.worker.midflight.test.js
// Re-enqueue after an active job if push_seq moved mid-flight. Needs Redis.

const test = require("node:test");
const { mock } = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");

const marketplaceSync = require("../services/marketplace/sync.service");
const { enqueueChannelJob } = require("../queues/channel.queue");
const { attachSyncListingProcessor } = require("./channel.worker");

// Gives a wrongful async side effect time to show up before asserting.
function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function mockListingPushSeq(getter) {
  mock.method(marketplaceSync, "getListingPushSeq", async () => getter());
}

test("a stock change arriving while a job is active results in a second job that pushes the newer quantity", async (t) => {
  const platform = `test-midflight-recover-${crypto.randomUUID()}`;
  const listingId = `listing-${crypto.randomUUID()}`;
  let pushSeq = 1;
  mockListingPushSeq(() => pushSeq);

  const appliedSeqs = [];
  let queue;
  mock.method(marketplaceSync, "syncListing", async (id, seq) => {
    appliedSeqs.push(seq);
    if (seq === 1) {
      // Bull swallows a same-jobId enqueue while job 1 is still active.
      pushSeq = 2;
      const before = await queue.getJobCounts();
      await enqueueChannelJob(platform, "sync_listing", { listingId, seq: 2 });
      const after = await queue.getJobCounts();
      assert.equal(
        before.waiting + before.active + before.delayed,
        after.waiting + after.active + after.delayed,
        "an enqueue for the same listing while job 1 is active must be swallowed, not create a second job",
      );
    }
    return { ok: true };
  });

  queue = attachSyncListingProcessor({ key: platform });
  t.after(async () => {
    await queue.close();
  });

  const secondJobDone = new Promise((resolve) => {
    let completions = 0;
    queue.on("completed", () => {
      completions++;
      if (completions === 2) resolve();
    });
  });

  await enqueueChannelJob(platform, "sync_listing", { listingId, seq: 1 }, { delay: 0 });
  await secondJobDone;

  assert.deepEqual(appliedSeqs, [1, 2], "the recovered second job must apply the newer seq (2), not repeat seq 1");
});

test("no re-enqueue when push_seq equals the applied seq", async (t) => {
  const platform = `test-midflight-noop-${crypto.randomUUID()}`;
  const listingId = `listing-${crypto.randomUUID()}`;
  mockListingPushSeq(() => 7); // unchanged — matches the seq the job applies

  const appliedSeqs = [];
  mock.method(marketplaceSync, "syncListing", async (id, seq) => {
    appliedSeqs.push(seq);
    return { ok: true };
  });

  const queue = attachSyncListingProcessor({ key: platform });
  t.after(async () => {
    await queue.close();
  });

  const firstCompleted = new Promise((resolve) => queue.once("completed", resolve));
  await enqueueChannelJob(platform, "sync_listing", { listingId, seq: 7 }, { delay: 0 });
  await firstCompleted;

  await wait(300);

  assert.deepEqual(appliedSeqs, [7], "an unchanged push_seq must never trigger a recovery re-enqueue");
});

test("a failed job does not trigger a re-enqueue", async (t) => {
  const platform = `test-midflight-failed-${crypto.randomUUID()}`;
  const listingId = `listing-${crypto.randomUUID()}`;
  // push_seq moved, but retries/breaker own failures, not recovery.
  mockListingPushSeq(() => 99);

  const appliedSeqs = [];
  mock.method(marketplaceSync, "syncListing", async (id, seq) => {
    appliedSeqs.push(seq);
    throw new Error("simulated failure");
  });

  const queue = attachSyncListingProcessor({ key: platform });
  t.after(async () => {
    await queue.close();
  });

  const failed = new Promise((resolve) => queue.once("failed", resolve));
  await enqueueChannelJob(platform, "sync_listing", { listingId, seq: 1 }, { attempts: 1, delay: 0 });
  await failed;

  await wait(300);

  assert.deepEqual(appliedSeqs, [1], "a failed job must never trigger a recovery re-enqueue, regardless of push_seq");
});
