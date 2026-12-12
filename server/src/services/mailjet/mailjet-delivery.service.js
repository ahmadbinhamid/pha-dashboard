// services/mailjet/mailjet-delivery.service.js
// Sends through a tenant's Mailjet; results match the SMTP mailer's shape.

const mailjetApi = require("./mailjet.api.service");
const connectionService = require("./mailjet-connection.service");
const { htmlToPlainText } = require("../../utils/emailHtml");
const { logger } = require("../../loaders/logging");
const { MAILJET } = require("../../constants/mailjet.constants");

const ERROR_MAX = 300;

/** One Send API v3.1 message from an already-rendered email. */
function toMessage(account, { to, toName, replyTo, subject, html, text, headers, customId, customCampaign }) {
  return {
    From: account.from,
    To: [{ Email: to, Name: toName || undefined }],
    ReplyTo: replyTo ? { Email: replyTo } : undefined,
    Subject: subject,
    HTMLPart: html,
    TextPart: text || htmlToPlainText(html),
    Headers: headers && Object.keys(headers).length ? headers : undefined,
    CustomID: customId ? String(customId).slice(0, MAILJET.CUSTOM_ID_MAX) : undefined,
    CustomCampaign: customCampaign || undefined,
    TrackOpens: "enabled",
    TrackClicks: "enabled",
  };
}

// A message-level 4xx is the address or content; 5xx is Mailjet's side.
function toResult(message) {
  if (message?.Status === "success") {
    const id = message.To?.[0]?.MessageID ?? message.To?.[0]?.MessageUUID ?? null;
    return { ok: true, permanent: false, providerMessageId: id == null ? null : String(id) };
  }
  const error = message?.Errors?.[0];
  const permanent = !error?.StatusCode || error.StatusCode < 500;
  const response = String(error?.ErrorMessage || "Mailjet rejected the message").slice(0, ERROR_MAX);
  const recipientRejected = permanent && /\bTo\b|Email/i.test(String(error?.ErrorRelatedTo ?? ""));
  return { ok: false, permanent, recipientRejected, response };
}

// Rejected keys flag the connection so later mail falls back to SMTP.
async function handleRequestError(tenantId, err) {
  if (err.code === "mailjet_auth") await connectionService.markAuthFailure(tenantId, err.message);
  logger.error("[mailjet] send request failed", { tenantId: String(tenantId), error: err.message, status: err.status });
  return { ok: false, permanent: !err.retryable, response: err.message };
}

/** Sends up to 50 messages; one result per message, in the same order. */
async function sendBatch(tenantId, account, mails) {
  const messages = mails.map((mail) => toMessage(account, mail));
  try {
    const results = await mailjetApi.sendMessages(account.creds, messages);
    return messages.map((_, i) => toResult(results[i]));
  } catch (err) {
    const failure = await handleRequestError(tenantId, err);
    return messages.map(() => failure);
  }
}

/** One message; never throws, like mailer.sendEmail. */
async function sendOne(tenantId, account, mail) {
  const [result] = await sendBatch(tenantId, account, [mail]);
  logger.info("[mailjet] send", { tenantId: String(tenantId), ok: result.ok, customId: mail.customId ?? null });
  return result;
}

module.exports = { sendBatch, sendOne };
