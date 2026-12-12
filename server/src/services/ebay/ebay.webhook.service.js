// services/ebay/ebay.webhook.service.js
// Each tenant's own ?wt= token (ebay.routes.js) resolves the tenant upstream.

const crypto = require("crypto");
const { getAppToken, apiBaseUrlFor, getNotificationPublicKey } = require("./ebay.api.service");
const { adjustStockBySku } = require("../inventory.service");
const { updateEbayOrderStatus } = require("../order.service");
const ChannelProcessedEvent = require("../../models/ChannelProcessedEvent");
const { logger } = require("../../loaders/logging");
const { MARKETPLACE_PLATFORM } = require("../../constants/marketplace.constants");
const { ORDER_STATUS } = require("../../constants/order.constants");

const TOPICS = ["ORDER.LINE_ITEMS_CREATED", "ORDER.LINE_ITEMS_UPDATED"];

function verifyChallenge(challengeCode, endpointUrl, verificationToken) {
  return crypto
    .createHash("sha256")
    .update(challengeCode + verificationToken + endpointUrl)
    .digest("hex");
}

function verifySignature(rawBody, signatureHeader, verificationToken) {
  if (!signatureHeader || !rawBody) return false;
  try {
    const expected = crypto
      .createHmac("sha256", verificationToken)
      .update(rawBody)
      .digest("base64");
    const providedBuf = Buffer.from(signatureHeader, "base64");
    const expectedBuf = Buffer.from(expected, "base64");
    if (providedBuf.length !== expectedBuf.length) return false;
    return crypto.timingSafeEqual(providedBuf, expectedBuf);
  } catch {
    return false;
  }
}

// X-EBAY-SIGNATURE is base64 JSON {alg, kid, signature, digest}; or null.
function parseSignatureHeader(header) {
  try {
    const parsed = JSON.parse(Buffer.from(String(header || ""), "base64").toString("utf8"));
    return parsed?.kid && parsed?.signature ? parsed : null;
  } catch {
    return null;
  }
}

/** eBay's ECDSA signature over the raw body, checked with its public key. */
async function verifyNotificationSignature(rawBody, header) {
  const sig = parseSignatureHeader(header);
  if (!sig || !rawBody) return false;
  const key = await getNotificationPublicKey(sig.kid);
  if (!key) return false;
  try {
    return crypto.verify(key.digest, rawBody, key.pem, Buffer.from(sig.signature, "base64"));
  } catch {
    return false;
  }
}

// Per-SKU claim (eBay notifies per line item); false if already claimed.
async function claimEvent(orderId, sku, action, quantity) {
  try {
    await ChannelProcessedEvent.create({
      platform: MARKETPLACE_PLATFORM.EBAY,
      orderId,
      sku,
      quantity,
      action,
      source: "webhook",
    });
    return true;
  } catch (err) {
    if (err.code === 11000) return false; // already handled
    throw err;
  }
}

async function processNotification(payload, tenant) {
  const topic = payload?.metadata?.topic;
  const data = payload?.notification?.data;

  if (!topic || !data) {
    logger.warn("[ebay.webhook] Missing topic or data in payload");
    return { processed: false };
  }

  // Never use notificationId: it's per delivery, so a retry would double-deduct.
  const orderId = data.orderId;

  if (topic === "ORDER.LINE_ITEMS_CREATED") {
    const sku = data.sku;
    const qty = Number(data.quantity) || 1;

    if (!sku) {
      logger.warn("[ebay.webhook] No SKU in ORDER.LINE_ITEMS_CREATED payload");
      return { processed: false };
    }

    if (!orderId) {
      // No stable key — log and bail rather than risk a double-deduction
      logger.warn("[ebay.webhook] ORDER.LINE_ITEMS_CREATED has no orderId — skipping to avoid double deduction");
      return { processed: false };
    }

    const claimed = await claimEvent(orderId, sku, "deduction", qty);
    if (!claimed) {
      logger.info(`[ebay.webhook] Order ${orderId} deduction for SKU ${sku} already recorded — skipping`);
      return { processed: false, reason: "already_processed" };
    }

    await adjustStockBySku(sku, -qty, tenant._id);

    logger.info(`[ebay.webhook] tenant ${tenant._id}: deducted ${qty} × ${sku} for order ${orderId}`);
    return { processed: true, topic, sku, qty: -qty };
  }

  if (topic === "ORDER.LINE_ITEMS_UPDATED") {
    const status = data.lineItemPaymentStatus || data.status;

    if (status === "CANCELLED" || status === "RETURNED") {
      const sku = data.sku;
      const qty = Number(data.quantity) || 1;

      if (!sku) return { processed: false };

      if (!orderId) {
        logger.warn("[ebay.webhook] ORDER.LINE_ITEMS_UPDATED has no orderId — skipping to avoid double restock");
        return { processed: false };
      }

      const claimed = await claimEvent(orderId, sku, "restock", qty);
      if (!claimed) {
        logger.info(`[ebay.webhook] Order ${orderId} restock for SKU ${sku} already recorded — skipping`);
        return { processed: false, reason: "already_processed" };
      }

      await adjustStockBySku(sku, qty, tenant._id);

      // We 200 before processing so eBay won't retry; the restock is committed.
      const localStatus = status === "CANCELLED" ? ORDER_STATUS.CANCELLED : ORDER_STATUS.REFUNDED;
      try {
        await updateEbayOrderStatus(orderId, { sku, quantity: qty, status: localStatus }, tenant._id);
      } catch (err) {
        logger.error(`[ebay.webhook] Failed to update order status for ${orderId}: ${err.message}`);
      }

      await ChannelProcessedEvent.updateOne(
        { platform: MARKETPLACE_PLATFORM.EBAY, orderId, action: "restock" },
        { $set: { lineItems: [{ sku, quantity: qty }] } },
      );

      logger.info(`[ebay.webhook] tenant ${tenant._id}: restored ${qty} × ${sku} for order ${orderId} (${status}), order status → ${localStatus}`);
      return { processed: true, topic, sku, qty };
    }

    return { processed: false, topic, reason: "status not a cancellation" };
  }

  logger.info(`[ebay.webhook] Ignored topic: ${topic}`);
  return { processed: false, topic, reason: "unhandled topic" };
}

async function subscribeToTopics(endpointUrl, verificationToken, settings) {
  const token = await getAppToken(settings);
  const notificationApi = `${apiBaseUrlFor(settings.sandbox)}/commerce/notification/v1`;
  const results = [];

  for (const topicId of TOPICS) {
    const res = await fetch(`${notificationApi}/subscription`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        "X-EBAY-C-MARKETPLACE-ID": settings.marketplace_id,
      },
      body: JSON.stringify({
        topicId,
        deliveryConfig: {
          endpoint: endpointUrl,
          verificationToken,
        },
      }),
    });

    const body = await res.json().catch(() => ({}));
    results.push({ topicId, status: res.status, body });
  }

  return results;
}

module.exports = {
  verifyChallenge,
  verifySignature,
  verifyNotificationSignature,
  processNotification,
  subscribeToTopics,
};
