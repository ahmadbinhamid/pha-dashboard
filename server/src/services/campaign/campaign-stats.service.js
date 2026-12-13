// services/campaign/campaign-stats.service.js
// Campaign performance: run totals, analytics and Mailjet stats pulls.

const Campaign = require("../../models/Campaign");
const CampaignRun = require("../../models/CampaignRun");
const mailjetApi = require("../mailjet/mailjet.api.service");
const { getApiCredentials } = require("../mailjet/mailjet-connection.service");
const { toObjectId } = require("../../utils/objectId");
const { httpError } = require("../../utils/http/httpError");
const { logger } = require("../../loaders/logging");
const { DELIVERY_TRANSPORT, RUN_STATUS } = require("../../constants/campaign.constants");
const {
  STATS_SYNC_WINDOW_DAYS,
  STATS_SYNC_INTERVAL_MINUTES,
  STATS_SYNC_BATCH_SIZE,
} = require("../../constants/mailjet.constants");

const DAY_MS = 24 * 60 * 60 * 1000;
const TOP_CAMPAIGNS_LIMIT = 10;
const MANUAL_SYNC_RUNS = 10;
const TRACKED_COUNTERS = ["delivered", "opened", "clicked", "bounced", "spam", "blocked", "unsubscribed"];
const COUNTERS = ["sent", "failed", "skipped", ...TRACKED_COUNTERS];

const isMailjet = { $eq: ["$transport", DELIVERY_TRANSPORT.MAILJET] };

// SMTP runs with saved links count their own clicks, via tracked redirects.
const isSmtpClickTracked = { $and: [{ $not: [isMailjet] }, { $isArray: "$links" }] };

// Tracked counters and their denominator come from Mailjet runs only.
const totalsGroup = () => ({
  runs: { $sum: 1 },
  tracked_sent: { $sum: { $cond: [isMailjet, "$sent", 0] } },
  smtp_click_sent: { $sum: { $cond: [isSmtpClickTracked, "$sent", 0] } },
  ...Object.fromEntries(COUNTERS.map((f) => [f, { $sum: `$${f}` }])),
});

const ratio = (part, whole) => (whole > 0 ? Math.round((part / whole) * 1000) / 10 : null);

/** Counts plus percentages; engagement is over delivered, else sent. */
function withRates(totals) {
  const t = { runs: 0, tracked_sent: 0, smtp_click_sent: 0, ...Object.fromEntries(COUNTERS.map((f) => [f, 0])), ...totals };
  const reached = t.delivered || t.tracked_sent;
  const clickBase = reached + t.smtp_click_sent;
  return {
    ...t,
    rates: {
      delivery: ratio(t.delivered, t.tracked_sent),
      open: ratio(t.opened, reached),
      click: ratio(t.clicked, clickBase),
      bounce: ratio(t.bounced, t.tracked_sent),
      unsubscribe: ratio(t.unsubscribed, reached),
      spam: ratio(t.spam, reached),
    },
  };
}

function stripId({ _id, ...rest }) {
  return rest;
}

/** Every run of one campaign, summed. */
async function getCampaignTotals(campaignId, tenantId) {
  const [row] = await CampaignRun.aggregate([
    { $match: { tenant_id: toObjectId(tenantId), campaign_id: toObjectId(campaignId) } },
    { $group: { _id: null, ...totalsGroup() } },
  ]);
  return withRates(row ? stripId(row) : {});
}

function rangeMatch(tenantId, { from, to }) {
  const match = { tenant_id: toObjectId(tenantId) };
  if (from || to) match.started_at = { ...(from && { $gte: new Date(from) }), ...(to && { $lte: new Date(to) }) };
  return match;
}

/** Tenant-wide totals in a date range, plus its busiest campaigns. */
async function getAnalytics(tenantId, range = {}) {
  const [facets] = await CampaignRun.aggregate([
    { $match: rangeMatch(tenantId, range) },
    {
      $facet: {
        totals: [{ $group: { _id: null, ...totalsGroup() } }],
        campaigns: [
          { $group: { _id: "$campaign_id", last_sent_at: { $max: "$started_at" }, ...totalsGroup() } },
          { $sort: { sent: -1 } },
          { $limit: TOP_CAMPAIGNS_LIMIT },
          { $lookup: { from: Campaign.collection.name, localField: "_id", foreignField: "_id", pipeline: [{ $project: { name: 1 } }], as: "c" } },
        ],
      },
    },
  ]);
  const totals = withRates(facets.totals[0] ? stripId(facets.totals[0]) : {});
  const campaigns = facets.campaigns.map(({ _id, c, ...row }) => ({
    campaign_id: _id,
    name: c[0]?.name ?? "Deleted campaign",
    ...withRates(row),
  }));
  return { totals, campaigns };
}

// MessageSentCount is Mailjet's "delivered to the receiving server".
function toCounters(stats) {
  return {
    delivered: stats.MessageSentCount ?? 0,
    opened: stats.MessageOpenedCount ?? 0,
    clicked: stats.MessageClickedCount ?? 0,
    bounced: (stats.MessageHardBouncedCount ?? 0) + (stats.MessageSoftBouncedCount ?? 0),
    spam: stats.MessageSpamCount ?? 0,
    blocked: stats.MessageBlockedCount ?? 0,
    unsubscribed: stats.MessageUnsubscribedCount ?? 0,
  };
}

/** $max: webhooks may already be ahead, and counts never go backwards. */
async function syncRunStats(run, creds) {
  const $set = { stats_synced_at: new Date() };
  const campaignId = await mailjetApi.findCampaignId(creds, run.provider_campaign);
  const stats = campaignId ? await mailjetApi.getCampaignStats(creds, campaignId) : null;
  const update = stats ? { $max: toCounters(stats), $set } : { $set };
  await CampaignRun.updateOne({ _id: run._id }, update);
}

/** Staff-triggered refresh for one campaign's recent Mailjet runs. */
async function refreshCampaignStats(campaignId, tenantId) {
  const creds = await getApiCredentials(tenantId);
  if (!creds) throw httpError("Connect your Mailjet account to refresh stats", 409);
  const runs = await CampaignRun.find({ tenant_id: tenantId, campaign_id: campaignId, transport: DELIVERY_TRANSPORT.MAILJET })
    .select("provider_campaign")
    .sort({ started_at: -1 })
    .limit(MANUAL_SYNC_RUNS)
    .lean();
  for (const run of runs) await syncRunStats(run, creds);
  return getCampaignTotals(campaignId, tenantId);
}

async function syncOne(run, credsByTenant) {
  const key = String(run.tenant_id);
  if (!credsByTenant.has(key)) credsByTenant.set(key, await getApiCredentials(run.tenant_id));
  const creds = credsByTenant.get(key);
  try {
    if (creds) await syncRunStats(run, creds);
    else await CampaignRun.updateOne({ _id: run._id }, { $set: { stats_synced_at: new Date() } });
  } catch (err) {
    logger.warn("[campaign-stats] sync failed", { runId: String(run._id), error: err.message });
    await CampaignRun.updateOne({ _id: run._id }, { $set: { stats_synced_at: new Date() } });
  }
}

/** Hourly backstop for missed webhooks, over recent Mailjet runs. */
async function sweepRunStats(now = new Date()) {
  const filter = {
    transport: DELIVERY_TRANSPORT.MAILJET,
    status: { $in: [RUN_STATUS.SENDING, RUN_STATUS.COMPLETED] },
    started_at: { $gte: new Date(now - STATS_SYNC_WINDOW_DAYS * DAY_MS) },
    $or: [{ stats_synced_at: null }, { stats_synced_at: { $lt: new Date(now - STATS_SYNC_INTERVAL_MINUTES * 60 * 1000) } }],
  };
  const credsByTenant = new Map();
  let synced = 0;
  for (;;) {
    const runs = await CampaignRun.find(filter).select("tenant_id provider_campaign").limit(STATS_SYNC_BATCH_SIZE).lean();
    for (const run of runs) await syncOne(run, credsByTenant);
    synced += runs.length;
    if (runs.length < STATS_SYNC_BATCH_SIZE) break;
  }
  return { synced };
}

module.exports = { getCampaignTotals, getAnalytics, refreshCampaignStats, sweepRunStats };
