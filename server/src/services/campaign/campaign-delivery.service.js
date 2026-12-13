// services/campaign/campaign-delivery.service.js
// Renders and sends one campaign email; the campaign worker calls these.

const config = require("../../config");
const { sendEmail } = require("../email/mailer");
const { renderDocument } = require("../email/templateLoader");
const { getCompanyProfile } = require("../tenant-settings.service");
const { fillMergeTags, withStoreMergeValues } = require("../../utils/emailHtml");
const { rewriteTrackedLinks, clickUrl } = require("../../utils/trackedLinks");
const { isHardBounce } = require("../../utils/smtpBounce");
const contactService = require("./contact.service");
const messageService = require("./campaign-message.service");
const { getSendingAccount } = require("../mailjet/mailjet-connection.service");
const mailjetDelivery = require("../mailjet/mailjet-delivery.service");
const { DEFAULT_LAYOUT } = require("./email-design.service");
const { CONTACT_STATUS, DELIVERY_RESULT } = require("../../constants/campaign.constants");
const { CUSTOM_ID_PREFIX } = require("../../constants/mailjet.constants");

const TEST_RECIPIENT = Object.freeze({ first_name: "Alex", last_name: "Sample", email: "" });
const PROFILE_TTL_MS = 5 * 60 * 1000;
const PROFILE_CACHE_MAX = 100;

// One profile read per tenant per few minutes, not one per recipient.
const profileCache = new Map();

async function cachedCompanyProfile(tenantId) {
  const key = String(tenantId);
  const hit = profileCache.get(key);
  if (hit && hit.expires > Date.now()) return hit.profile;
  const profile = await getCompanyProfile(tenantId);
  if (profileCache.size >= PROFILE_CACHE_MAX) profileCache.delete(profileCache.keys().next().value);
  profileCache.set(key, { profile, expires: Date.now() + PROFILE_TTL_MS });
  return profile;
}

// `m` ties an unsubscribe to the message, for the run's unsubscribe count.
function unsubscribeUrl(token, messageId) {
  const base = `${config.campaigns.publicApiUrl.replace(/\/$/, "")}/api/v1/campaigns/unsubscribe/${token}`;
  return messageId ? `${base}?m=${messageId}` : base;
}

// RFC 8058 one-click unsubscribe, required by Gmail and Yahoo bulk rules.
const unsubscribeHeaders = (url) => ({ "List-Unsubscribe": `<${url}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" });

// Spam Act 2003 wants the sender identified; address and phone where known.
function senderDetails(profile) {
  const address = profile.pickup_location?.address;
  return [profile.company_name, address, profile.phone].filter(Boolean).join(" · ");
}

/** Body with web links routed through click tracking, for real sends only. */
function trackedBody(content, recipient) {
  if (!content.run_id || !recipient?._id) return content.body_html;
  return rewriteTrackedLinks(content.body_html, content.links, (i) => clickUrl(content.run_id, i, recipient._id));
}

/** Subject and full HTML document for one recipient. */
function renderCampaignEmail({ content, contact: recipient, profile, unsubscribe }) {
  const contact = withStoreMergeValues(recipient, profile, config.emailBrand.appName);
  const subject = fillMergeTags(content.subject, contact, { escape: false });
  const html = renderDocument(
    "campaign",
    {
      app_name: profile.company_name || config.emailBrand.appName,
      support_email: profile.email || null,
      preheader: fillMergeTags(content.preheader, contact, { escape: false }),
      body_html: fillMergeTags(trackedBody(content, recipient), contact),
      layout: content.layout || DEFAULT_LAYOUT,
      sender_details: senderDetails(profile),
      unsubscribe_url: unsubscribe,
    },
    subject,
  );
  return { subject, html };
}

/** Sends `content` to one contact; returns a DELIVERY_RESULT and permanence. */
async function deliverToContact(content, contactId, { marketing, customId } = {}) {
  const contact = await contactService.findContactForDelivery(contactId);
  // Unsubscribed between fan-out and send: honour it, don't count a failure.
  if (!contact || contact.status !== CONTACT_STATUS.SUBSCRIBED) return { result: DELIVERY_RESULT.SKIPPED };
  if (String(contact.tenant_id) !== String(content.tenant_id)) return { result: DELIVERY_RESULT.SKIPPED };

  const profile = await cachedCompanyProfile(contact.tenant_id);
  const unsubscribe = unsubscribeUrl(contact.unsubscribe_token);
  const { subject, html } = renderCampaignEmail({ content, contact, profile, unsubscribe });
  const sent = await sendEmail({
    tenantId: contact.tenant_id,
    fromName: profile.company_name || undefined,
    replyTo: profile.email || undefined,
    to: contact.email,
    subject,
    html,
    template: "campaign",
    headers: unsubscribeHeaders(unsubscribe),
    marketing,
    customId,
  });
  if (sent.ok) await contactService.markContactEmailed(contact._id);
  else if (isHardBounce(sent)) await contactService.markContactBounced(contact._id, sent.response);
  return { result: sent.ok ? DELIVERY_RESULT.SENT : DELIVERY_RESULT.FAILED, permanent: sent.permanent };
}

/** Test send with sample merge values and a dead unsubscribe link. */
async function deliverTest(content, to) {
  const profile = await cachedCompanyProfile(content.tenant_id);
  const contact = { ...TEST_RECIPIENT, email: to };
  const { subject, html } = renderCampaignEmail({ content, contact, profile, unsubscribe: "#" });
  const sent = await sendEmail({
    tenantId: content.tenant_id,
    fromName: profile.company_name || undefined,
    replyTo: profile.email || undefined,
    to,
    subject: `[Test] ${subject}`,
    html,
    template: "campaign",
    marketing: true,
  });
  return sent;
}

/** One recipient's Mailjet message, tagged so its events find the run. */
function batchMail(content, contact, profile, run) {
  const unsubscribe = unsubscribeUrl(contact.unsubscribe_token, contact.message_id);
  const { subject, html } = renderCampaignEmail({ content, contact, profile, unsubscribe });
  const name = [contact.first_name, contact.last_name].filter(Boolean).join(" ");
  return {
    to: contact.email,
    toName: name || undefined,
    replyTo: profile.email || undefined,
    subject,
    html,
    headers: unsubscribeHeaders(unsubscribe),
    customId: `${CUSTOM_ID_PREFIX.CAMPAIGN_MESSAGE}:${contact.message_id}`,
    customCampaign: run.provider_campaign,
  };
}

function splitEligible(contactIds, contacts) {
  const eligible = contacts.filter((c) => c.status === CONTACT_STATUS.SUBSCRIBED);
  const ok = new Set(eligible.map((c) => String(c._id)));
  return { eligible, skippedIds: contactIds.filter((id) => !ok.has(String(id))) };
}

// Fails the claimed messages when the account stopped being able to send.
async function failClaimed(claimed, reason) {
  const ids = claimed.map((c) => c.message_id);
  await messageService.recordResults(ids, ids.map(() => ({ ok: false, response: reason })));
  return ids.length;
}

/** Applies Mailjet's results: retryable ones are handed back unless final. */
async function settleBatch(claimed, results, finalAttempt) {
  const retry = (r) => !r.ok && !r.permanent && !finalAttempt;
  const settled = claimed.map((c, i) => ({ c, r: results[i] })).filter(({ r }) => !retry(r));
  const retried = claimed.filter((_, i) => retry(results[i]));
  await messageService.recordResults(settled.map(({ c }) => c.message_id), settled.map(({ r }) => r));
  await messageService.releaseClaims(retried.map((c) => c.message_id));
  const sent = settled.filter(({ r }) => r.ok).map(({ c }) => c._id);
  await contactService.markContactsEmailed(sent);
  for (const { c, r } of settled) if (isHardBounce(r)) await contactService.markContactBounced(c._id, r.response);
  return { sent: sent.length, failed: settled.length - sent.length, retry: retried.length > 0 };
}

/** Sends one Mailjet batch for a run; returns counter deltas. */
async function deliverBatch(run, content, contactIds, { finalAttempt }) {
  const contacts = await contactService.findContactsForBatch(run.tenant_id, contactIds);
  const { eligible, skippedIds } = splitEligible(contactIds, contacts);
  const { claimed, stranded, skipped } = await messageService.claimBatch(run, eligible, skippedIds);
  const counts = { sent: 0, failed: stranded, skipped, retry: false };
  if (!claimed.length) return counts;
  const account = await getSendingAccount(run.tenant_id);
  if (!account) return { ...counts, failed: counts.failed + (await failClaimed(claimed, "Mailjet can't send for this store")) };
  const profile = await cachedCompanyProfile(run.tenant_id);
  const named = { ...account, from: { ...account.from, Name: account.from.Name || profile.company_name || undefined } };
  const mails = claimed.map((contact) => batchMail(content, contact, profile, run));
  const results = await mailjetDelivery.sendBatch(run.tenant_id, named, mails);
  const settled = await settleBatch(claimed, results, finalAttempt);
  return { sent: settled.sent, failed: counts.failed + settled.failed, skipped, retry: settled.retry };
}

/** Full HTML exactly as a sample recipient would get it, for the editor. */
async function renderPreview(content) {
  const profile = await cachedCompanyProfile(content.tenant_id);
  return renderCampaignEmail({ content, contact: TEST_RECIPIENT, profile, unsubscribe: "#" });
}

module.exports = { deliverToContact, deliverBatch, deliverTest, renderPreview };
