// src/services/email/mailer.js

const nodemailer = require("nodemailer");
const { logger } = require("../../loaders/logging");
const config = require("../../config");
const { getTransporterForTenant } = require("./smtp.keys.service");
const { renderDocument } = require("./templateLoader");
const { htmlToPlainText } = require("../../utils/emailHtml");
const { getSendingAccount } = require("../mailjet/mailjet-connection.service");
const mailjetDelivery = require("../mailjet/mailjet-delivery.service");

function platformDkim() {
  const { domainName, keySelector, privateKey } = config.smtp.dkim;
  return domainName && keySelector && privateKey ? { domainName, keySelector, privateKey } : undefined;
}

// Platform transporter for system mail and tenants without their own SMTP.
const platformTransporter = nodemailer.createTransport({
  host: config.smtp.host,
  port: config.smtp.port,
  secure: config.smtp.port === 465, // implicit TLS on 465; others use STARTTLS
  auth: {
    user: config.smtp.user,
    pass: config.smtp.pass,
  },
  dkim: platformDkim(),
  // Pooled + rate-limited so concurrent jobs don't trip provider throttles.
  pool: true,
  maxConnections: config.smtp.maxConnections,
  rateLimit: config.smtp.rateLimit,
  rateDelta: config.smtp.rateDeltaMs,
});

const domainOf = (address) => String(address || "").split("@")[1]?.replace(/>$/, "") || null;

// SMTP 5xx is a permanent rejection; retrying only damages sender reputation.
const isPermanentFailure = (err) => err?.responseCode >= 500 && err?.responseCode < 600;

/** Picks transporter and From; tenant SMTP wins, platform mailbox otherwise. */
async function resolveSender({ from, fromName, tenantId }) {
  if (from) return { transporter: platformTransporter, from, via: "platform" };
  if (tenantId) {
    const tenantSmtp = await getTransporterForTenant(tenantId);
    if (tenantSmtp) {
      const { creds } = tenantSmtp;
      const name = fromName || creds.fromName || creds.user;
      // Most SMTP hosts reject a From that isn't the authenticated mailbox.
      const address = creds.fromEmail || creds.user;
      return { transporter: tenantSmtp.transporter, from: `"${name}" <${address}>`, via: "tenant" };
    }
  }
  const name = fromName || config.emailBrand.fromName;
  return { transporter: platformTransporter, from: `"${name}" <${config.emailBrand.fromEmail}>`, via: "platform" };
}

// Marketing mail uses the tenant's Mailjet once it can send; else SMTP.
async function mailjetAccountFor({ marketing, tenantId, from, attachments }) {
  if (!marketing || !tenantId || from || attachments?.length) return null;
  return getSendingAccount(tenantId);
}

async function sendViaMailjet(account, { tenantId, fromName, replyTo, to, subject, html, text, headers, customId }) {
  const named = { ...account, from: { ...account.from, Name: account.from.Name || fromName } };
  return mailjetDelivery.sendOne(tenantId, named, { to, replyTo, subject, html, text, headers, customId });
}

/** Sends one message; returns { ok, permanent, … } and never throws. */
async function sendEmail(mail) {
  const account = await mailjetAccountFor(mail);
  if (account) return sendViaMailjet(account, mail);
  return sendViaSmtp(mail);
}

async function sendViaSmtp({ from, fromName, replyTo, to, subject, html, text, attachments, headers, tenantId, template }) {
  const sender = await resolveSender({ from, fromName, tenantId });
  const mail = {
    from: sender.from,
    to,
    replyTo: replyTo || undefined,
    subject,
    html,
    text: text || (html ? htmlToPlainText(html) : undefined),
    attachments,
    headers,
  };
  const meta = {
    template,
    tenantId: tenantId ? String(tenantId) : null,
    via: sender.via,
    fromDomain: domainOf(sender.from),
    to,
    subject,
  };

  try {
    const info = await sender.transporter.sendMail(mail);
    logger.info("[mailer] accepted", {
      ...meta,
      messageId: info.messageId,
      accepted: info.accepted,
      rejected: info.rejected,
      response: info.response,
    });
    const rejected = Boolean(info.rejected?.length);
    return { ok: !rejected, permanent: rejected, recipientRejected: rejected, response: info.response };
  } catch (err) {
    const permanent = isPermanentFailure(err);
    logger.error("[mailer] send failed", {
      ...meta,
      error: err.message,
      code: err.code,
      responseCode: err.responseCode,
      response: err.response,
      command: err.command,
      permanent,
    });
    return { ok: false, permanent, responseCode: err.responseCode, response: err.response };
  }
}

/** Bull "send" processor for platform.worker's email queue. */
async function processEmailJob(job) {
  const { to, subject, template, variables, from, fromName, replyTo, tenantId, text, attachments, marketing } = job.data;
  const html = renderDocument(template, variables, subject);
  const mail = { from, fromName, replyTo, tenantId, to, subject, html, text, attachments, template, marketing };
  const result = await sendEmail(mail);
  if (result.ok) return true;
  if (result.permanent) await job.discard();
  throw new Error(result.permanent ? "Email permanently rejected" : "Failed to send email");
}

module.exports = { sendEmail, processEmailJob };
