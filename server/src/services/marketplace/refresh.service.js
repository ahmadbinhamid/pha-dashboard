// services/marketplace/refresh.service.js
// Re-pushes stale listings so channels like Google don't silently expire them.

const { logger } = require("../../loaders/logging");
const MarketplaceListing = require("../../models/MarketplaceListing");
const ChannelConnection = require("../../models/ChannelConnection");
const config = require("../../config");
const registry = require("./registry");
// Not destructured, so tests can mock.method() these at call time.
const channelQueue = require("../../queues/channel.queue");
const circuitBreaker = require("./circuitBreaker");
const { LISTING_STATE } = require("../../constants/marketplace.constants");
const { inactiveTenantIds } = require("../tenant.service");

// Never throws for one tenant's failure; other tenants must still be swept.
async function sweepStaleListings(platformKey) {
  // NOTE: kill switch checked first so a disabled sweep does no work at all.
  if (!config.channels.refreshSweepEnabled) {
    logger.info(`[refresh.service] refresh sweep disabled via CHANNEL_REFRESH_SWEEP_ENABLED — skipping ${platformKey}`);
    return { skipped: true, reason: "sweep_disabled" };
  }

  const adapter = registry.getAdapter(platformKey);

  // NOTE: absent/null is opt-out (eBay); treating it as 0 would sweep all.
  const refreshIntervalDays = adapter.refreshIntervalDays;
  if (!refreshIntervalDays) {
    logger.info(`[refresh.service] "${platformKey}" declares no refreshIntervalDays — sweep is a no-op`);
    return { skipped: true, reason: "not_applicable" };
  }

  const staleBefore = new Date(Date.now() - refreshIntervalDays * 24 * 60 * 60 * 1000);
  const chunkSize = config.channels.batchChunkSize;

  // Unique (tenant, platform) index: each connected tenant is visited once.
  const inactive = await inactiveTenantIds();
  const connectionCursor = ChannelConnection.find({ platform: platformKey, tenant_id: { $nin: inactive } })
    .select("tenant_id")
    .lean()
    .cursor();

  for (let conn = await connectionCursor.next(); conn != null; conn = await connectionCursor.next()) {
    try {
      await sweepTenant(platformKey, conn.tenant_id, staleBefore, chunkSize);
    } catch (err) {
      logger.error(`[refresh.service] ${platformKey}/${conn.tenant_id}: sweep failed: ${err.message}`);
    }
  }

  return { ok: true };
}

async function sweepTenant(platformKey, tenantId, staleBefore, chunkSize) {
  const adapter = registry.getAdapter(platformKey);

  // Same "not connected" (null settings) and breaker gates as sync.service.
  const settings = typeof adapter.loadSettings === "function" ? await adapter.loadSettings(tenantId) : null;
  if (settings === null) {
    logger.info(`[refresh.service] ${platformKey}/${tenantId}: not connected — skipping sweep`);
    return;
  }

  if (await circuitBreaker.isOpen(tenantId, platformKey)) {
    logger.info(`[refresh.service] ${platformKey}/${tenantId}: circuit open — skipping sweep`);
    return;
  }

  // NOTE: $lt alone matches null (never pushed, not stale); $ne excludes it.
  const cursor = MarketplaceListing.find({
    tenant_id: tenantId,
    platform: platformKey,
    state: LISTING_STATE.ACTIVE,
    synced_at: { $ne: null, $lt: staleBefore },
  })
    .select("_id")
    .lean()
    .cursor();

  let staleCount = 0;
  let jobsEnqueued = 0;
  let chunk = [];

  const flush = async () => {
    if (!chunk.length) return;
    // Reuses sync_batch for its fencing, breaker and logs; it isn't debounced.
    await channelQueue.enqueueChannelJob(platformKey, "sync_batch", { tenantId, listingIds: chunk });
    jobsEnqueued++;
    chunk = [];
  };

  for (let listing = await cursor.next(); listing != null; listing = await cursor.next()) {
    staleCount++;
    chunk.push(listing._id);
    if (chunk.length >= chunkSize) await flush();
  }
  await flush();

  // Always logged (not gated by logSuccesses): the sweep's only visibility.
  logger.info(
    `[refresh.service] ${platformKey}/${tenantId}: ${staleCount} stale listing(s) found, ${jobsEnqueued} sync_batch job(s) enqueued`,
  );
}

module.exports = { sweepStaleListings };
