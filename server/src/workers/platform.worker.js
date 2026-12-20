// src/workers/platform.worker.js
// Email, push, search, order sweeps, tenant purges and image resizing.

require("dotenv").config();
const { connectMongo } = require("../loaders/mongoose");
require("../models/index"); // register all schemas before any populate()/query
const { logger } = require("../loaders/logging");
const { installGracefulShutdown } = require("../utils/gracefulShutdown");
const webSocketService = require("../services/websocket.service");
const config = require("../config");

const { emailQueue } = require("../queues/email.queue");
const { processEmailJob } = require("../services/email/mailer");
const inventoryDigestService = require("../services/inventory-digest.service");

const { pushQueue } = require("../queues/push.queue");
const { processPushJob } = require("../services/push.service");
const { PUSH_JOB } = require("../constants/push.constants");

const { searchQueue } = require("../queues/search.queue");
const { ensureProductsCollection } = require("../services/search/product.search.schema");
const { indexProduct, deleteProductFromIndex } = require("../services/search/product.search.service");
const { findProductByIdForIndexing } = require("../services/product.service");

const { campaignQueue } = require("../queues/campaign.queue");
const campaignService = require("../services/campaign/campaign.service");
const campaignStatsService = require("../services/campaign/campaign-stats.service");
const { STATS_SYNC_INTERVAL_MINUTES } = require("../constants/mailjet.constants");
const followUpService = require("../services/followup/follow-up.service");
const automationService = require("../services/campaign/automation.service");
const chatInactivity = require("../services/chat/chat-inactivity.service");
const { CAMPAIGN_JOB } = require("../constants/campaign.constants");

const { orderQueue } = require("../queues/order.queue");
const { sweepOverdueInvoices } = require("../services/order-overdue.service");

const { platformQueue } = require("../queues/platform.queue");
const tenantPurge = require("../services/platform/tenant-purge.service");
const { generateAttachmentVariants } = require("../services/image-variant.service");
const { sweepReportSchedules } = require("../services/report-schedule.service");
const { PLATFORM_JOB } = require("../constants/platform.constants");

connectMongo().catch((err) => {
  logger.error(`[platformWorker] MongoDB connection failed: ${err.message}`);
  process.exit(1);
});

// Notifications raised here reach open dashboards through the API's sockets.
webSocketService.initializeEmitter();

ensureProductsCollection().catch((err) => {
  logger.error(`[platformWorker] failed to ensure Typesense collection: ${err.message}`);
});

// ── email ──

// NOTE: named processor "send"; enqueueEmailJob adds jobs under that name.
emailQueue.process("send", 5, processEmailJob);

emailQueue.isReady().then(() => logger.info("[emailQueue] ready"));
emailQueue.on("completed", (job) => logger.info(`[emailQueue] completed ${job.id}`));
emailQueue.on("failed", (job, err) =>
  logger.error(`[emailQueue] failed ${job?.id}: ${err?.message}`, {
    template: job?.data?.template,
    attemptsMade: job?.attemptsMade,
  }),
);

// ── low stock digest: its own job name on emailQueue ──

emailQueue.process("low_stock_digest_sweep", 1, async () => {
  logger.info("[emailQueue] low_stock_digest_sweep starting");
  return inventoryDigestService.sweepLowStockDigests();
});

/** Schedules one repeatable sweep, dropping schedules from older intervals. */
async function scheduleRepeatable(queue, name, everyMinutes) {
  // Repeatables are keyed by interval too; clear old ones or two would run.
  const existing = await queue.getRepeatableJobs();
  for (const job of existing) {
    if (job.name !== name) continue;
    await queue.removeRepeatableByKey(job.key);
    logger.info(`[${queue.name}Queue] removed stale ${name} schedule: ${job.key}`);
  }

  await queue.add(
    name,
    {},
    {
      repeat: { every: everyMinutes * 60 * 1000 },
      jobId: `${name}_repeat`,
      removeOnComplete: true,
      removeOnFail: false,
      attempts: 3,
      backoff: { type: "exponential", delay: 5_000 },
    },
  );
}

emailQueue.isReady().then(() =>
  scheduleRepeatable(emailQueue, "low_stock_digest_sweep", config.inventory.digestSweepIntervalMinutes),
);

// ── push alerts ──

pushQueue.process(PUSH_JOB.SEND, config.push.sendConcurrency, processPushJob);

pushQueue.isReady().then(() => logger.info("[pushQueue] ready"));
pushQueue.on("failed", (job, err) =>
  logger.error(`[pushQueue] failed ${job?.id}: ${err?.message}`, { attemptsMade: job?.attemptsMade }),
);

// ── search ──

// Re-fetches at process time so a long-queued job indexes the latest state.
searchQueue.process("index_product", 4, async (job) => {
  const { productId } = job.data;
  const product = await findProductByIdForIndexing(productId);
  if (!product) {
    await deleteProductFromIndex(productId);
    return;
  }
  await indexProduct(product);
});

searchQueue.process("delete_product", 4, async (job) => {
  const { productId } = job.data;
  await deleteProductFromIndex(productId);
});

searchQueue.isReady().then(() => logger.info("[searchQueue] ready"));
searchQueue.on("completed", (job) => logger.info(`[searchQueue] completed job ${job.id} (${job.name})`));
searchQueue.on("failed", (job, err) => logger.error(`[searchQueue] failed job ${job?.id} (${job?.name}): ${err?.message}`));

// ── orders ──

orderQueue.process("overdue_invoice_sweep", 1, async () => {
  logger.info("[orderQueue] overdue_invoice_sweep starting");
  return sweepOverdueInvoices();
});

orderQueue.isReady().then(() =>
  scheduleRepeatable(orderQueue, "overdue_invoice_sweep", config.orders.overdueSweepIntervalMinutes),
);
orderQueue.on("completed", (job) => logger.info(`[orderQueue] completed job ${job.id} (${job.name})`));
orderQueue.on("failed", (job, err) => logger.error(`[orderQueue] failed job ${job?.id} (${job?.name}): ${err?.message}`));

// ── campaigns ──

campaignQueue.process(CAMPAIGN_JOB.FANOUT, 1, campaignService.processFanoutJob);
campaignQueue.process(CAMPAIGN_JOB.SEND, config.campaigns.sendConcurrency, campaignService.processSendJob);
campaignQueue.process(CAMPAIGN_JOB.SEND_BATCH, config.campaigns.sendConcurrency, campaignService.processSendBatchJob);
campaignQueue.process(CAMPAIGN_JOB.TEST, 1, campaignService.processTestJob);
campaignQueue.process(CAMPAIGN_JOB.FOLLOW_UP_SEND, config.campaigns.sendConcurrency, followUpService.processFollowUpSendJob);
campaignQueue.process(CAMPAIGN_JOB.FOLLOW_UP_SWEEP, 1, async () => {
  if (!config.campaigns.sweepEnabled) return { skipped: true };
  return followUpService.sweepFollowUps();
});
campaignQueue.process(CAMPAIGN_JOB.AUTOMATION_SEND, config.campaigns.sendConcurrency, automationService.processAutomationSendJob);
campaignQueue.process(CAMPAIGN_JOB.AUTOMATION_SWEEP, 1, async () => {
  if (!config.campaigns.sweepEnabled) return { skipped: true };
  return automationService.sweepAutomations();
});
campaignQueue.process(CAMPAIGN_JOB.STATS_SYNC, 1, async () => {
  if (!config.campaigns.sweepEnabled) return { skipped: true };
  return campaignStatsService.sweepRunStats();
});
campaignQueue.process(CAMPAIGN_JOB.SWEEP, 1, async () => {
  if (!config.campaigns.sweepEnabled) return { skipped: true };
  return campaignService.sweepDueCampaigns();
});

campaignQueue.isReady().then(async () => {
  await scheduleRepeatable(campaignQueue, CAMPAIGN_JOB.SWEEP, config.campaigns.sweepIntervalMinutes);
  await scheduleRepeatable(campaignQueue, CAMPAIGN_JOB.FOLLOW_UP_SWEEP, config.campaigns.followUpSweepIntervalMinutes);
  await scheduleRepeatable(campaignQueue, CAMPAIGN_JOB.AUTOMATION_SWEEP, config.campaigns.automationSweepIntervalMinutes);
  await scheduleRepeatable(campaignQueue, CAMPAIGN_JOB.STATS_SYNC, STATS_SYNC_INTERVAL_MINUTES);
});
campaignQueue.on("failed", (job, err) =>
  logger.error(`[campaignQueue] failed job ${job?.id} (${job?.name}): ${err?.message}`, {
    attemptsMade: job?.attemptsMade,
  }),
);

// ── tenant purges ──

platformQueue.process(PLATFORM_JOB.PURGE_TENANT, 1, async (job) => {
  const { tenantId, actorId, actorEmail, ip } = job.data;
  logger.info(`[platformQueue] purge_tenant ${tenantId} starting`);
  return tenantPurge.purgeTenant(tenantId, { user: actorId ? { _id: actorId, email: actorEmail } : null, ip });
});

platformQueue.process(PLATFORM_JOB.PURGE_SWEEP, 1, async () => {
  logger.info("[platformQueue] purge_sweep starting");
  return tenantPurge.sweepExpiredArchives();
});

// ── chat inactivity ──

platformQueue.process(PLATFORM_JOB.CHAT_INACTIVITY_SWEEP, 1, () => chatInactivity.sweepInactiveConversations());

// ── scheduled reports ──

platformQueue.process(PLATFORM_JOB.REPORT_SWEEP, 1, () => sweepReportSchedules());

// ── image variants ──

// NOTE: concurrency 2: sharp is CPU-bound and already uses its own threads.
platformQueue.process(PLATFORM_JOB.IMAGE_VARIANTS, 2, (job) => generateAttachmentVariants(job.data.attachmentId));

platformQueue.isReady().then(async () => {
  await scheduleRepeatable(platformQueue, PLATFORM_JOB.PURGE_SWEEP, config.platform.purgeSweepIntervalHours * 60);
  await scheduleRepeatable(platformQueue, PLATFORM_JOB.CHAT_INACTIVITY_SWEEP, config.chat.inactivitySweepIntervalMinutes);
  await scheduleRepeatable(platformQueue, PLATFORM_JOB.REPORT_SWEEP, config.reports.sweepIntervalMinutes);
});
platformQueue.on("completed", (job) => logger.info(`[platformQueue] completed job ${job.id} (${job.name})`));
platformQueue.on("failed", (job, err) =>
  logger.error(`[platformQueue] failed job ${job?.id} (${job?.name}): ${err?.message}`),
);

installGracefulShutdown({
  name: "platformWorker",
  getQueues: () => [emailQueue, pushQueue, searchQueue, orderQueue, campaignQueue, platformQueue],
});
