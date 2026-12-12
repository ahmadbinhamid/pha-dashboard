// services/mailjet/mailjet-connection.service.js
// Sole owner of a tenant's Mailjet keys, sender and callback registration.

const crypto = require("crypto");
const config = require("../../config");
const MailjetConnection = require("../../models/MailjetConnection");
const mailjetApi = require("./mailjet.api.service");
const { encrypt, decrypt, packCiphertext, unpackCiphertext } = require("../../utils/crypto/tokenCipher");
const { httpError } = require("../../utils/http/httpError");
const { logger } = require("../../loaders/logging");
const { CONNECTION_STATUS } = require("../../constants/tenant.constants");
const { SENDER_STATUS, MAILJET_EVENT } = require("../../constants/mailjet.constants");

const ACCOUNT_TTL_MS = 60 * 1000;
const ACCOUNT_CACHE_MAX = 200;
const LOCAL_HOST = /^https?:\/\/(localhost|127\.|0\.0\.0\.0|\[::1\])/i;
const TRACKED_EVENTS = Object.values(MAILJET_EVENT);

// Per process; the TTL bounds how long the worker sees a stale account.
const accountCache = new Map();

function clearAccountCache(tenantId) {
  accountCache.delete(String(tenantId));
}

const newWebhookToken = () => crypto.randomBytes(24).toString("hex");

function webhookUrl(token) {
  return `${config.campaigns.publicApiUrl.replace(/\/$/, "")}/api/v1/campaigns/mailjet/webhook/${token}`;
}

const maskKey = (key) => (key ? `••••${key.slice(-4)}` : null);

function credsOf(connection) {
  return { apiKey: connection.api_key, secretKey: decrypt(unpackCiphertext(connection.secret_key_ct)) };
}

async function findConnection(tenantId, { withSecret = false } = {}) {
  const query = MailjetConnection.findOne({ tenant_id: tenantId });
  if (withSecret) query.select("+secret_key_ct");
  return query.lean();
}

function toStatus(connection) {
  if (!connection) {
    return { connected: false, connection_status: CONNECTION_STATUS.NOT_CONNECTED, sender_status: SENDER_STATUS.NONE };
  }
  return {
    connected: connection.status === CONNECTION_STATUS.CONNECTED,
    connection_status: connection.status,
    api_key_hint: maskKey(connection.api_key),
    account_email: connection.account_email,
    connected_at: connection.connected_at,
    last_error: connection.last_error,
    sender_email: connection.sender_email,
    sender_name: connection.sender_name,
    sender_status: connection.sender_status,
    webhook_registered: Boolean(connection.webhook_registered_at),
    webhook_error: connection.webhook_error,
  };
}

async function getStatus(tenantId) {
  return toStatus(await findConnection(tenantId));
}

// Mailjet can't call localhost; stats are then pulled by the sync sweep.
async function registerWebhooks(creds, token) {
  const url = webhookUrl(token);
  if (LOCAL_HOST.test(url)) {
    return { webhook_registered_at: null, webhook_error: "Mailjet can't reach a local API; stats sync hourly instead" };
  }
  try {
    await mailjetApi.upsertEventCallbacks(creds, url, TRACKED_EVENTS);
    return { webhook_registered_at: new Date(), webhook_error: null };
  } catch (err) {
    return { webhook_registered_at: null, webhook_error: err.message };
  }
}

async function senderFields(creds, email) {
  if (!email) return {};
  const sender = await mailjetApi.findSender(creds, email);
  return { sender_status: sender?.Status === "Active" ? SENDER_STATUS.ACTIVE : SENDER_STATUS.PENDING };
}

/** Verifies the keys with Mailjet before anything is stored. */
async function connect(tenantId, { api_key, secret_key }) {
  const creds = { apiKey: api_key.trim(), secretKey: secret_key.trim() };
  const account = await mailjetApi.verifyAccount(creds);
  const existing = await findConnection(tenantId);
  const token = existing?.webhook_token ?? newWebhookToken();
  const $set = {
    api_key: creds.apiKey,
    secret_key_ct: packCiphertext(encrypt(creds.secretKey)),
    status: CONNECTION_STATUS.CONNECTED,
    account_email: account.email,
    connected_at: new Date(),
    last_error: null,
    webhook_token: token,
    ...(await registerWebhooks(creds, token)),
    ...(await senderFields(creds, existing?.sender_email)),
  };
  await MailjetConnection.updateOne({ tenant_id: tenantId }, { $set }, { upsert: true });
  clearAccountCache(tenantId);
  logger.info("[mailjet] connected", { tenantId: String(tenantId), webhooks: Boolean($set.webhook_registered_at) });
  return getStatus(tenantId);
}

/** Drops our callbacks from the account (best effort), then the keys. */
async function disconnect(tenantId) {
  const connection = await findConnection(tenantId, { withSecret: true });
  if (!connection) return getStatus(tenantId);
  try {
    await mailjetApi.removeEventCallbacks(credsOf(connection), webhookUrl(connection.webhook_token));
  } catch (err) {
    logger.warn("[mailjet] callback cleanup failed", { tenantId: String(tenantId), error: err.message });
  }
  await MailjetConnection.deleteOne({ tenant_id: tenantId });
  clearAccountCache(tenantId);
  return getStatus(tenantId);
}

async function requireConnection(tenantId) {
  const connection = await findConnection(tenantId, { withSecret: true });
  if (!connection) throw httpError("Connect your Mailjet account first", 409);
  return connection;
}

/** Registers the From address; Mailjet emails it an activation link. */
async function setSender(tenantId, { email, name }) {
  const connection = await requireConnection(tenantId);
  const sender = await mailjetApi.createSender(credsOf(connection), { email, name });
  const status = sender?.Status === "Active" ? SENDER_STATUS.ACTIVE : SENDER_STATUS.PENDING;
  await MailjetConnection.updateOne(
    { tenant_id: tenantId },
    { $set: { sender_email: email, sender_name: name || null, sender_status: status } },
  );
  clearAccountCache(tenantId);
  return getStatus(tenantId);
}

/** Re-reads the sender's status after the owner clicks Mailjet's link. */
async function refreshSender(tenantId) {
  const connection = await requireConnection(tenantId);
  if (!connection.sender_email) throw httpError("Add a sender address first", 409);
  const creds = credsOf(connection);
  const $set = await senderFields(creds, connection.sender_email);
  if (!connection.webhook_registered_at) Object.assign($set, await registerWebhooks(creds, connection.webhook_token));
  await MailjetConnection.updateOne({ tenant_id: tenantId }, { $set });
  clearAccountCache(tenantId);
  return getStatus(tenantId);
}

const isUsable = (c) => c?.status === CONNECTION_STATUS.CONNECTED && c.sender_status === SENDER_STATUS.ACTIVE;

/** Keys and From for sending, or null when Mailjet can't send yet. */
async function getSendingAccount(tenantId) {
  const key = String(tenantId);
  const hit = accountCache.get(key);
  if (hit && hit.expires > Date.now()) return hit.account;
  const connection = await findConnection(tenantId, { withSecret: true });
  const account = isUsable(connection)
    ? { creds: credsOf(connection), from: { Email: connection.sender_email, Name: connection.sender_name || undefined } }
    : null;
  if (accountCache.size >= ACCOUNT_CACHE_MAX) accountCache.delete(accountCache.keys().next().value);
  accountCache.set(key, { account, expires: Date.now() + ACCOUNT_TTL_MS });
  return account;
}

/** Rejected keys stop routing mail to Mailjet until the owner reconnects. */
async function markAuthFailure(tenantId, message) {
  await MailjetConnection.updateOne(
    { tenant_id: tenantId },
    { $set: { status: CONNECTION_STATUS.ERROR, last_error: message } },
  );
  clearAccountCache(tenantId);
}

async function findTenantIdByWebhookToken(token) {
  const connection = await MailjetConnection.findOne({ webhook_token: token }).select("tenant_id").lean();
  return connection?.tenant_id ?? null;
}

/** Keys for a background stats pull, even before a sender is active. */
async function getApiCredentials(tenantId) {
  const connection = await findConnection(tenantId, { withSecret: true });
  return connection?.status === CONNECTION_STATUS.CONNECTED ? credsOf(connection) : null;
}

module.exports = {
  getStatus,
  connect,
  disconnect,
  setSender,
  refreshSender,
  getSendingAccount,
  getApiCredentials,
  markAuthFailure,
  findTenantIdByWebhookToken,
};
