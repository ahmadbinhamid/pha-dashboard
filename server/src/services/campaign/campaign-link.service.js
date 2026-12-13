// services/campaign/campaign-link.service.js
// Records clicks on tracked campaign links and reports clicks per link.

const mongoose = require("mongoose");
const CampaignRun = require("../../models/CampaignRun");
const CampaignLinkClick = require("../../models/CampaignLinkClick");
const { DELIVERY_TRANSPORT } = require("../../constants/campaign.constants");

const oid = (id) => new mongoose.Types.ObjectId(String(id));

/** Counts a click and returns where to send the reader; null if unknown. */
async function recordClick(runId, index, contactId) {
  const run = await CampaignRun.findById(runId).select("tenant_id campaign_id links transport").lean();
  const target = run?.links?.[index];
  if (!target) return null;
  const now = new Date();
  const res = await CampaignLinkClick.updateOne(
    { run_id: run._id, link_index: index, contact_id: contactId },
    {
      $inc: { clicks: 1 },
      $set: { last_clicked_at: now },
      $setOnInsert: { tenant_id: run.tenant_id, campaign_id: run.campaign_id },
    },
    { upsert: true },
  );
  // Mailjet counts clicks itself; SMTP runs rely on ours, once per person.
  if (res.upsertedCount && run.transport === DELIVERY_TRANSPORT.SMTP) {
    const firstForPerson = (await CampaignLinkClick.countDocuments({ run_id: run._id, contact_id: contactId })) === 1;
    if (firstForPerson) await CampaignRun.updateOne({ _id: run._id }, { $inc: { clicked: 1 } });
  }
  return target;
}

/** Clicks per URL across a campaign's runs, most clicked first. */
async function linkStats(tenantId, campaignId) {
  const [rows, runs] = await Promise.all([
    CampaignLinkClick.aggregate([
      { $match: { tenant_id: oid(tenantId), campaign_id: oid(campaignId) } },
      { $group: { _id: { run: "$run_id", link: "$link_index" }, clicks: { $sum: "$clicks" }, people: { $sum: 1 } } },
    ]),
    CampaignRun.find({ tenant_id: tenantId, campaign_id: campaignId }).select("links").lean(),
  ]);
  const linksByRun = new Map(runs.map((r) => [String(r._id), r.links ?? []]));
  const byUrl = new Map();
  for (const r of rows) {
    const url = linksByRun.get(String(r._id.run))?.[r._id.link];
    if (!url) continue;
    const acc = byUrl.get(url) ?? { url, clicks: 0, unique_clicks: 0 };
    acc.clicks += r.clicks;
    acc.unique_clicks += r.people;
    byUrl.set(url, acc);
  }
  return [...byUrl.values()].sort((a, b) => b.clicks - a.clicks);
}

module.exports = { recordClick, linkStats };
