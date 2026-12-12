// services/mailjet/mailjet-webhook.service.js
// Applies Mailjet events: run counters, bounces and opt-outs, per tenant.

const mongoose = require("mongoose");
const { findTenantIdByWebhookToken } = require("./mailjet-connection.service");
const { recordEngagement } = require("../campaign/campaign-message.service");
const contactService = require("../campaign/contact.service");
const { logger } = require("../../loaders/logging");
const { MAILJET_EVENT, CUSTOM_ID_PREFIX } = require("../../constants/mailjet.constants");
const { ENGAGEMENT_FIELDS } = require("../../constants/campaign.constants");

const FIELD_BY_EVENT = Object.freeze({
  [MAILJET_EVENT.SENT]: ENGAGEMENT_FIELDS.delivered,
  [MAILJET_EVENT.OPEN]: ENGAGEMENT_FIELDS.opened,
  [MAILJET_EVENT.CLICK]: ENGAGEMENT_FIELDS.clicked,
  [MAILJET_EVENT.BOUNCE]: ENGAGEMENT_FIELDS.bounced,
  [MAILJET_EVENT.SPAM]: ENGAGEMENT_FIELDS.spam,
  [MAILJET_EVENT.BLOCKED]: ENGAGEMENT_FIELDS.blocked,
  [MAILJET_EVENT.UNSUB]: ENGAGEMENT_FIELDS.unsubscribed,
});

/** The CampaignMessage id from "cm:<id>", or null for any other mail. */
function campaignMessageId(customId) {
  const [prefix, id] = String(customId ?? "").split(":");
  return prefix === CUSTOM_ID_PREFIX.CAMPAIGN_MESSAGE && mongoose.isValidObjectId(id) ? id : null;
}

const eventTime = (event) => (Number(event.time) > 0 ? new Date(Number(event.time) * 1000) : new Date());

const isHardBounce = (event) => event.event === MAILJET_EVENT.BOUNCE && (event.hard_bounce === true || event.hard_bounce === "true");

// A spam complaint is treated as an unsubscribe: never mail them again.
async function applySuppression(tenantId, event) {
  if (!event.email) return;
  if (isHardBounce(event)) {
    await contactService.markEmailBounced(tenantId, event.email, [event.error_related_to, event.error].filter(Boolean).join(": "));
  } else if (event.event === MAILJET_EVENT.SPAM || event.event === MAILJET_EVENT.UNSUB) {
    await contactService.optOutEmail(tenantId, event.email);
  }
}

async function applyEvent(tenantId, event) {
  const field = FIELD_BY_EVENT[event?.event];
  if (!field) return;
  const messageId = campaignMessageId(event.CustomID);
  if (messageId) await recordEngagement(tenantId, messageId, field, eventTime(event));
  await applySuppression(tenantId, event);
}

/** False for an unknown token; one bad event never sinks the rest. */
async function processWebhook(token, payload) {
  const tenantId = await findTenantIdByWebhookToken(token);
  if (!tenantId) return false;
  const events = Array.isArray(payload) ? payload : [payload];
  for (const event of events) {
    try {
      await applyEvent(tenantId, event);
    } catch (err) {
      logger.error("[mailjet-webhook] event failed", { tenantId: String(tenantId), event: event?.event, error: err.message });
    }
  }
  return true;
}

module.exports = { processWebhook };
