// services/campaign/campaign-message.service.js
// Per-recipient records of Mailjet runs: claim, outcome, tracking events.

const CampaignMessage = require("../../models/CampaignMessage");
const CampaignRun = require("../../models/CampaignRun");
const { MESSAGE_STATUS, ENGAGEMENT_FIELDS } = require("../../constants/campaign.constants");

const ERROR_MAX = 300;
const COUNTER_BY_FIELD = Object.freeze(Object.fromEntries(Object.entries(ENGAGEMENT_FIELDS).map(([k, v]) => [v, k])));

function insertOp(run, contactId, email, status) {
  return {
    updateOne: {
      filter: { run_id: run._id, contact_id: contactId },
      update: { $setOnInsert: { tenant_id: run.tenant_id, campaign_id: run.campaign_id, email, status } },
      upsert: true,
    },
  };
}

// Interrupted mid-send: may have gone out, so it is never sent again.
async function failStranded(rows) {
  const stranded = rows.filter((r) => r.status === MESSAGE_STATUS.SENDING).map((r) => r._id);
  if (stranded.length) {
    const $set = { status: MESSAGE_STATUS.FAILED, error: "Interrupted mid-send; not retried to avoid duplicates" };
    await CampaignMessage.updateMany({ _id: { $in: stranded } }, { $set });
  }
  return stranded.length;
}

/** Claims a batch's unsent messages; skips count only on first insert. */
async function claimBatch(run, eligible, skippedIds) {
  const ops = [
    ...eligible.map((c) => insertOp(run, c._id, c.email, MESSAGE_STATUS.QUEUED)),
    ...skippedIds.map((id) => insertOp(run, id, null, MESSAGE_STATUS.SKIPPED)),
  ];
  if (!ops.length) return { claimed: [], stranded: 0, skipped: 0 };
  const written = await CampaignMessage.bulkWrite(ops, { ordered: false });
  const skipped = Object.keys(written.upsertedIds ?? {}).filter((i) => Number(i) >= eligible.length).length;
  const ids = eligible.map((c) => c._id);
  const rows = await CampaignMessage.find({ run_id: run._id, contact_id: { $in: ids } }).select("contact_id status").lean();
  const stranded = await failStranded(rows);
  const queued = new Map(rows.filter((r) => r.status === MESSAGE_STATUS.QUEUED).map((r) => [String(r.contact_id), r._id]));
  if (queued.size) {
    const filter = { _id: { $in: [...queued.values()] }, status: MESSAGE_STATUS.QUEUED };
    await CampaignMessage.updateMany(filter, { $set: { status: MESSAGE_STATUS.SENDING } });
  }
  const claimed = eligible.filter((c) => queued.has(String(c._id))).map((c) => ({ ...c, message_id: queued.get(String(c._id)) }));
  return { claimed, stranded, skipped };
}

function resultOp(messageId, result, now) {
  const $set = result.ok
    ? { status: MESSAGE_STATUS.SENT, provider_message_id: result.providerMessageId, sent_at: now, error: null }
    : { status: MESSAGE_STATUS.FAILED, error: String(result.response || "Send failed").slice(0, ERROR_MAX) };
  return { updateOne: { filter: { _id: messageId }, update: { $set } } };
}

/** Stores each message's outcome in one write. */
async function recordResults(messageIds, results) {
  if (!messageIds.length) return;
  const now = new Date();
  await CampaignMessage.bulkWrite(messageIds.map((id, i) => resultOp(id, results[i], now)), { ordered: false });
}

/** Hands claimed messages back to the queue so a retry sends them. */
async function releaseClaims(messageIds) {
  if (!messageIds.length) return;
  await CampaignMessage.updateMany(
    { _id: { $in: messageIds }, status: MESSAGE_STATUS.SENDING },
    { $set: { status: MESSAGE_STATUS.QUEUED } },
  );
}

/** Final-attempt crash: fails what's unsettled so the run can complete. */
async function failUnsettled(run, contactIds, reason) {
  const open = [MESSAGE_STATUS.QUEUED, MESSAGE_STATUS.SENDING];
  const filter = { run_id: run._id, contact_id: { $in: contactIds } };
  const { modifiedCount } = await CampaignMessage.updateMany(
    { ...filter, status: { $in: open } },
    { $set: { status: MESSAGE_STATUS.FAILED, error: reason } },
  );
  const known = new Set((await CampaignMessage.find(filter).select("contact_id").lean()).map((r) => String(r.contact_id)));
  const missing = contactIds.filter((id) => !known.has(String(id)));
  if (missing.length) {
    const base = { tenant_id: run.tenant_id, run_id: run._id, campaign_id: run.campaign_id, status: MESSAGE_STATUS.FAILED };
    await CampaignMessage.insertMany(missing.map((id) => ({ ...base, contact_id: id, error: reason })), { ordered: false });
  }
  return modifiedCount + missing.length;
}

/** First occurrence of an event only, so repeats and retries count once. */
async function recordEngagement(tenantId, messageId, field, at = new Date()) {
  const counter = COUNTER_BY_FIELD[field];
  if (!counter) return false;
  const message = await CampaignMessage.findOneAndUpdate(
    { _id: messageId, tenant_id: tenantId, [field]: null },
    { $set: { [field]: at } },
    { projection: { run_id: 1 } },
  ).lean();
  if (!message) return false;
  await CampaignRun.updateOne({ _id: message.run_id, tenant_id: tenantId }, { $inc: { [counter]: 1 } });
  return true;
}

module.exports = { claimBatch, recordResults, releaseClaims, failUnsettled, recordEngagement };
