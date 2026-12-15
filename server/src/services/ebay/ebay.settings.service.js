// services/ebay/ebay.settings.service.js
// eBay settings, stored on the tenant's eBay ChannelConnection.

const crypto = require("crypto");
const ChannelConnection = require("../../models/ChannelConnection");
const { logger } = require("../../loaders/logging");
const { encrypt, decrypt } = require("../../utils/crypto/tokenCipher");
const { EBAY_CONNECTION_STATUS } = require("../../constants/ebay.constants");
const { CHANNEL_CONNECTION_STATUS } = require("../../constants/channel.constants");
const { MARKETPLACE_PLATFORM } = require("../../constants/marketplace.constants");

const PLATFORM = MARKETPLACE_PLATFORM.EBAY;
const CONN_SECRET_FIELDS = "+refresh_token_ct";

// Ciphertext parts joined on ".", which base64 never contains.
function packCiphertext({ ciphertext, iv, tag }) {
  if (!ciphertext) return null;
  return `${iv}.${tag}.${ciphertext}`;
}

function unpackCiphertext(packed) {
  if (!packed) return { ciphertext: null, iv: null, tag: null };
  const [iv, tag, ciphertext] = packed.split(".");
  return { ciphertext, iv, tag };
}

// Status <-> legacy value; 'degraded' maps to ERROR, which the frontend knows.
function statusToLegacy(status) {
  switch (status) {
    case CHANNEL_CONNECTION_STATUS.CONNECTED:
      return EBAY_CONNECTION_STATUS.CONNECTED;
    case CHANNEL_CONNECTION_STATUS.DEGRADED:
    case CHANNEL_CONNECTION_STATUS.ERROR:
      return EBAY_CONNECTION_STATUS.ERROR;
    case CHANNEL_CONNECTION_STATUS.DISCONNECTED:
    default:
      return EBAY_CONNECTION_STATUS.NOT_CONNECTED;
  }
}

function legacyToStatus(connectionStatus) {
  switch (connectionStatus) {
    case EBAY_CONNECTION_STATUS.CONNECTED:
      return CHANNEL_CONNECTION_STATUS.CONNECTED;
    case EBAY_CONNECTION_STATUS.ERROR:
    case EBAY_CONNECTION_STATUS.TOKEN_EXPIRED:
    case EBAY_CONNECTION_STATUS.REVOKED:
      return CHANNEL_CONNECTION_STATUS.ERROR;
    default:
      return CHANNEL_CONNECTION_STATUS.DISCONNECTED;
  }
}

// The flat settings shape the eBay services and Settings UI read.
function toSettingsShape(conn) {
  if (!conn) return {};
  const refresh_token = decrypt(unpackCiphertext(conn.refresh_token_ct));

  return {
    _id: conn._id,
    tenant_id: conn.tenant_id,
    connection_status: statusToLegacy(conn.status),
    connected_at: conn.connected_at ?? null,
    last_error: conn.last_error ?? null,
    status_reason: conn.status_reason ?? null,

    marketplace_id: conn.marketplace_id ?? "EBAY_AU",
    sandbox: conn.sandbox ?? false,

    merchant_location_key: conn.merchant_location_key ?? null,
    fulfillment_policy_id: conn.fulfillment_policy_id ?? null,
    payment_policy_id: conn.payment_policy_id ?? null,
    return_policy_id: conn.return_policy_id ?? null,

    warehouse_street: conn.warehouse_street ?? null,
    warehouse_city: conn.warehouse_city ?? null,
    warehouse_state: conn.warehouse_state ?? null,
    warehouse_postcode: conn.warehouse_postcode ?? null,
    warehouse_country: conn.warehouse_country ?? "AU",
    warehouse_phone: conn.warehouse_phone ?? null,

    webhook_token: conn.webhook_token ?? null,
    verification_token: conn.verification_token ?? null,

    created_at: conn.created_at,
    updated_at: conn.updated_at,

    refresh_token,
  };
}

async function findConnection(tenantId) {
  return ChannelConnection.findOne({ tenant_id: tenantId, platform: PLATFORM }).select(CONN_SECRET_FIELDS).lean();
}

async function getSettings(tenantId) {
  try {
    return toSettingsShape(await findConnection(tenantId));
  } catch (err) {
    // Never throw into the request path; a failed read reads as not connected.
    logger.warn("[ebay.settings] ChannelConnection read failed", { tenantId: String(tenantId), error: err.message });
    return {};
  }
}

async function upsertSettings(tenantId, update) {
  const { refresh_token, ...rest } = update;
  const setFields = { ...rest };

  if (refresh_token !== undefined) {
    const { ciphertext, iv, tag } = encrypt(refresh_token);
    setFields.refresh_token_ct = packCiphertext({ ciphertext, iv, tag });
    setFields.status = refresh_token ? CHANNEL_CONNECTION_STATUS.CONNECTED : CHANNEL_CONNECTION_STATUS.DISCONNECTED;
    setFields.connected_at = refresh_token ? new Date() : null;
    // A fresh login clears the breaker count and any reauth flag.
    if (refresh_token) Object.assign(setFields, { last_error: null, consecutive_failures: 0, status_reason: null });
  }

  const conn = await ChannelConnection.findOneAndUpdate(
    { tenant_id: tenantId, platform: PLATFORM },
    { $set: setFields, $setOnInsert: { tenant_id: tenantId, platform: PLATFORM } },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
  )
    .select(CONN_SECRET_FIELDS)
    .lean();

  logger.info("[ebay.settings] Settings updated", { tenantId: String(tenantId), fields: Object.keys(setFields) });
  return toSettingsShape(conn);
}

// Records a failure (e.g. revoked token) so Settings can show it.
async function markConnectionError(tenantId, { status = EBAY_CONNECTION_STATUS.ERROR, message } = {}) {
  await ChannelConnection.updateOne(
    { tenant_id: tenantId, platform: PLATFORM },
    { $set: { status: legacyToStatus(status), last_error: message ?? null }, $setOnInsert: { tenant_id: tenantId, platform: PLATFORM } },
    { upsert: true, setDefaultsOnInsert: true },
  );
  logger.warn("[ebay.settings] Connection marked as errored", { tenantId: String(tenantId), status, message });
}

async function ensureVerificationToken(tenantId) {
  let conn = await ChannelConnection.findOne({ tenant_id: tenantId, platform: PLATFORM });
  if (!conn) conn = new ChannelConnection({ tenant_id: tenantId, platform: PLATFORM });

  if (!conn.verification_token) {
    conn.verification_token = crypto.randomBytes(32).toString("hex");
    await conn.save();
    logger.info("[ebay.settings] Verification token generated and saved", { tenantId: String(tenantId) });
  }

  return conn.verification_token;
}

// Opaque id in the shared webhook URL, in place of the tenant's real _id.
async function ensureWebhookToken(tenantId) {
  let conn = await ChannelConnection.findOne({ tenant_id: tenantId, platform: PLATFORM });
  if (!conn) conn = new ChannelConnection({ tenant_id: tenantId, platform: PLATFORM });

  if (!conn.webhook_token) {
    conn.webhook_token = crypto.randomBytes(24).toString("hex");
    await conn.save();
    logger.info("[ebay.settings] Webhook token generated and saved", { tenantId: String(tenantId) });
  }

  return conn.webhook_token;
}

// Webhook tenant from its opaque token.
async function findByWebhookToken(webhookToken) {
  if (!webhookToken) return null;

  const conn = await ChannelConnection.findOne({ webhook_token: webhookToken, platform: PLATFORM })
    .select(CONN_SECRET_FIELDS)
    .lean();
  return conn ? toSettingsShape(conn) : null;
}

// Every connected eBay tenant, for the poll loop.
async function listConfiguredTenants() {
  const conns = await ChannelConnection.find({ platform: PLATFORM, refresh_token_ct: { $ne: null } })
    .select(CONN_SECRET_FIELDS)
    .lean();
  return conns.map(toSettingsShape);
}

module.exports = {
  getSettings,
  upsertSettings,
  markConnectionError,
  ensureVerificationToken,
  ensureWebhookToken,
  findByWebhookToken,
  listConfiguredTenants,
};
