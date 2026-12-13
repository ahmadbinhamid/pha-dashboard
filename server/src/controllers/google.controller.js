// Thin HTTP layer for Google OAuth connect; DB/API work is in services/google.

const oauthService = require("../services/google/google.oauth.service");
const channelService = require("../services/marketplace/channel.service");
const { logger } = require("../loaders/logging");
const { relayCallback, finishConnect } = require("../utils/http/oauthConnect");
const { success, badRequest, systemfailure } = require("../utils/http/response");

// Merchant Center requires a verified storefront domain, so gate on it first.
exports.getConnectUrl = async (req, res) => {
  try {
    const storefrontCheck = await channelService.checkStorefrontRequirement(req.tenantId, "google");
    if (!storefrontCheck.ok) return badRequest(res, storefrontCheck.reason);

    const url = oauthService.buildConsentUrl({ tenantId: req.tenantId, userId: req.user._id });
    return success(res, { url });
  } catch (err) {
    return systemfailure(res, err);
  }
};

// Public: Google redirects here after consent; nothing is stored yet.
exports.oauthCallback = relayCallback("google", oauthService.OAUTH_STATE_PURPOSE);

exports.finishOAuth = finishConnect("google", oauthService.OAUTH_STATE_PURPOSE, async (tenantId, code) => {
  await oauthService.savePendingConnection({ tenantId, code });
  return "choose_account";
});

// Never hard-fails: listSupported=false lets the UI fall back to manual entry.
exports.getAccounts = async (req, res) => {
  try {
    const accounts = await oauthService.listAccessibleAccounts(req.tenantId);
    return success(res, { accounts, listSupported: true });
  } catch (err) {
    if (err.code === "NO_PENDING_CONNECTION") return badRequest(res, err.message);
    logger.warn("[google.controller] accounts.list unavailable — falling back to manual entry", {
      tenantId: String(req.tenantId),
      error: err.message,
    });
    return success(res, { accounts: [], listSupported: false, message: err.message });
  }
};

// Finishes connect once the tenant picks or types a Merchant Center account.
exports.completeConnect = async (req, res) => {
  try {
    const { merchantId, targetCountry } = req.body;
    if (!merchantId) return badRequest(res, "merchantId is required");
    if (!targetCountry) return badRequest(res, "targetCountry is required");
    const feedLabel = req.body.feedLabel || targetCountry;
    const contentLanguage = req.body.contentLanguage || "en";

    // Best-effort: reject a mismatched merchantId before ensureDataSource.
    let verifiedAccountIds;
    try {
      const accounts = await oauthService.listAccessibleAccounts(req.tenantId);
      verifiedAccountIds = accounts.map((a) => String(a.accountId));
    } catch {
      verifiedAccountIds = undefined;
    }

    const conn = await oauthService.completeConnection({
      tenantId: req.tenantId,
      merchantId,
      feedLabel,
      contentLanguage,
      targetCountry,
      verifiedAccountIds,
    });

    if (!conn) {
      return badRequest(res, "No pending Google OAuth session found for this tenant — start the connect flow again.");
    }

    // Kick off the first full-catalogue sync now the data source is ready.
    try {
      const { enqueueChannelJob } = require("../queues/channel.queue");
      // A full sync far outlasts the queue's 60s default timeout.
      await enqueueChannelJob("google", "sync_batch", { tenantId: String(req.tenantId) }, { timeout: 30 * 60_000 });
    } catch (err) {
      // An enqueue failure must not turn a saved connection into an error.
      logger.warn("[google.controller] failed to enqueue initial sync_batch after connect", {
        tenantId: String(req.tenantId),
        error: err.message,
      });
    }

    logger.info("[google.controller] Tenant finished connecting via OAuth", { tenantId: String(req.tenantId) });
    return success(res, { connected: true });
  } catch (err) {
    // badRequest() has no `reason` slot; the frontend maps reason to its copy.
    const KNOWN_REASONS = {
      GCP_REGISTRATION_PENDING: "registration_pending",
      GCP_REGISTRATION_CONFLICT: "registration_conflict",
      MERCHANT_NOT_ACCESSIBLE: "merchant_not_accessible",
      NO_PENDING_CONNECTION: "no_pending_connection",
    };
    const reason = KNOWN_REASONS[err.code];
    if (reason) {
      return res.status(400).json({ status: "Fail", systemfailure: false, message: err.message, reason, data: null });
    }
    logger.error("[google.controller] completeConnect error", { error: err.message, code: err.code });
    return systemfailure(res, err);
  }
};
