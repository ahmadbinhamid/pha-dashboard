// services/email/smtp.keys.service.js
// Sole owner of encrypted SMTP passwords; others use getTransporterForTenant.

const nodemailer = require("nodemailer");
const Tenant = require("../../models/Tenant");
const { logger } = require("../../loaders/logging");
const { encrypt, decrypt } = require("../../utils/crypto/tokenCipher");
const { assertPublicHost } = require("../../utils/publicHost");
const { httpError } = require("../../utils/http/httpError");
const config = require("../../config");
const { CONNECTION_STATUS } = require("../../constants/tenant.constants");

const SMTP_SELECT = "+smtp_pass_ciphertext +smtp_pass_iv +smtp_pass_tag";

function decryptPass(tenant) {
  return decrypt({ ciphertext: tenant.smtp_pass_ciphertext, iv: tenant.smtp_pass_iv, tag: tenant.smtp_pass_tag });
}

// NOTE: production only, as local mail catchers run on localhost.
async function assertSafeHost(host) {
  if (config.env === "production") await assertPublicHost(host);
}

function buildTransporter({ host, port, user, pass }) {
  return nodemailer.createTransport({
    host,
    port,
    // 587/25/2525 all expect STARTTLS, not implicit TLS.
    secure: port === 465,
    auth: { user, pass },
    // Conservative pooling: tenant mailbox providers throttle aggressively.
    pool: true,
    maxConnections: 2,
    rateLimit: 5,
    rateDelta: 1000,
  });
}

function fingerprint(creds) {
  return [creds.host, creds.port, creds.user, creds.pass].join("|");
}

// Cleared on credential change so a rotated password can't be reused.
const _transporterCache = new Map(); // tenantId -> { transporter, fingerprint }

function clearTransporterCache(tenantId) {
  const cached = _transporterCache.get(String(tenantId));
  if (cached) cached.transporter.close();
  _transporterCache.delete(String(tenantId));
}

async function getDecryptedSmtpCredentials(tenantId) {
  const tenant = await Tenant.findById(tenantId).select(
    `${SMTP_SELECT} smtp_host smtp_port smtp_user smtp_from_name smtp_from_email`,
  );
  if (!tenant || !tenant.smtp_host || !tenant.smtp_port || !tenant.smtp_user) return null;
  const pass = decryptPass(tenant);
  if (!pass) return null;

  return {
    host: tenant.smtp_host,
    port: tenant.smtp_port,
    user: tenant.smtp_user,
    pass,
    fromName: tenant.smtp_from_name,
    fromEmail: tenant.smtp_from_email,
  };
}

// Returns null (not a throw) when this tenant hasn't configured their own SMTP.
async function getTransporterForTenant(tenantId) {
  const creds = await getDecryptedSmtpCredentials(tenantId);
  if (!creds) return null;

  // Checked per use as well as on save: DNS can change after saving.
  await assertSafeHost(creds.host);

  const key = String(tenantId);
  const fp = fingerprint(creds);
  const cached = _transporterCache.get(key);
  if (cached && cached.fingerprint === fp) return { transporter: cached.transporter, creds };

  const transporter = buildTransporter(creds);
  _transporterCache.set(key, { transporter, fingerprint: fp });
  return { transporter, creds };
}

// Verifies before saving. Omitted `pass` keeps the saved one; "" clears it.
async function updateSmtpCredentials(tenantId, { host, port, user, pass, from_name, from_email }) {
  const tenant = await Tenant.findById(tenantId).select(SMTP_SELECT);
  if (!tenant) throw httpError("Tenant not found", 404);

  if (from_name !== undefined) tenant.smtp_from_name = from_name || null;
  if (from_email !== undefined) tenant.smtp_from_email = from_email || null;

  const disconnecting = pass === "";
  if (disconnecting) {
    tenant.smtp_host = null;
    tenant.smtp_port = null;
    tenant.smtp_user = null;
    tenant.smtp_pass_ciphertext = null;
    tenant.smtp_pass_iv = null;
    tenant.smtp_pass_tag = null;
    tenant.smtp_connection_status = CONNECTION_STATUS.NOT_CONNECTED;
    tenant.smtp_connected_at = null;
    tenant.smtp_last_error = null;
    clearTransporterCache(tenantId);
    await tenant.save();
    logger.info("[smtp.keys] Credentials cleared", { tenantId: String(tenantId) });
    return getSmtpStatus(tenantId);
  }

  const finalHost = host !== undefined ? host || null : tenant.smtp_host;
  const finalPort = port !== undefined ? port || null : tenant.smtp_port;
  const finalUser = user !== undefined ? user || null : tenant.smtp_user;
  const finalPass = pass !== undefined && pass ? pass : decryptPass(tenant);

  const credentialsChanged = host !== undefined || port !== undefined || user !== undefined || (pass !== undefined && pass);

  if (credentialsChanged) {
    if (!finalHost || !finalPort || !finalUser || !finalPass) {
      throw httpError("Host, port, username and password are all required to connect", 400);
    }

    await assertSafeHost(finalHost);
    try {
      await buildTransporter({ host: finalHost, port: finalPort, user: finalUser, pass: finalPass }).verify();
    } catch (err) {
      tenant.smtp_connection_status = CONNECTION_STATUS.ERROR;
      tenant.smtp_last_error = err.message;
      await tenant.save();
      throw httpError(`SMTP server rejected these credentials: ${err.message}`, 400);
    }

    tenant.smtp_host = finalHost;
    tenant.smtp_port = finalPort;
    tenant.smtp_user = finalUser;
    const { ciphertext, iv, tag } = encrypt(finalPass);
    tenant.smtp_pass_ciphertext = ciphertext;
    tenant.smtp_pass_iv = iv;
    tenant.smtp_pass_tag = tag;
    tenant.smtp_connection_status = CONNECTION_STATUS.CONNECTED;
    tenant.smtp_connected_at = new Date();
    tenant.smtp_last_error = null;
    clearTransporterCache(tenantId);
  }

  await tenant.save();
  logger.info("[smtp.keys] Credentials updated", { tenantId: String(tenantId), connected: credentialsChanged });
  return getSmtpStatus(tenantId);
}

async function getSmtpStatus(tenantId) {
  const tenant = await Tenant.findById(tenantId);
  if (!tenant) throw httpError("Tenant not found", 404);

  return {
    connected: tenant.smtp_connection_status === CONNECTION_STATUS.CONNECTED,
    connection_status: tenant.smtp_connection_status,
    host: tenant.smtp_host,
    port: tenant.smtp_port,
    user: tenant.smtp_user,
    from_name: tenant.smtp_from_name,
    from_email: tenant.smtp_from_email,
    last_error: tenant.smtp_last_error,
  };
}

module.exports = {
  getDecryptedSmtpCredentials,
  getTransporterForTenant,
  clearTransporterCache,
  updateSmtpCredentials,
  getSmtpStatus,
};
