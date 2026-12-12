// controllers/ebay.controller.js

const ebayApiService = require("../services/ebay/ebay.api.service");
const webhookService = require("../services/ebay/ebay.webhook.service");
const settingsService = require("../services/ebay/ebay.settings.service");
const oauthService = require("../services/ebay/ebay.oauth.service");
const catalogService = require("../services/ebay/ebay.catalog.service");
const policiesService = require("../services/ebay/ebay.policies.service");
const accountDeletionService = require("../services/ebay/ebay.account-deletion.service");
const tenantService = require("../services/tenant.service");
const { logger } = require("../loaders/logging");
const config = require("../config");
const {
  success,
  badRequest,
  notFound,
  unauthorized,
  systemfailure,
} = require("../utils/http/response");

exports.getStatus = async (req, res) => {
  try {
    const settings = await settingsService.getSettings(req.tenantId);
    const configured = ebayApiService.credentialsConfigured(settings);

    if (!configured) {
      return success(res, {
        connected: false,
        reason: "eBay is not connected for this store — set a refresh token in eBay settings",
      });
    }

    const token = await ebayApiService.getAccessToken(settings);
    return success(res, { connected: !!token });
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.getSettings = async (req, res) => {
  try {
    const settings = await settingsService.getSettings(req.tenantId);
    return success(res, settings);
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.updateSettings = async (req, res) => {
  try {
    const {
      marketplace_id,
      sandbox,
      merchant_location_key,
      fulfillment_policy_id,
      payment_policy_id,
      return_policy_id,
      warehouse_street,
      warehouse_city,
      warehouse_state,
      warehouse_postcode,
      warehouse_country,
      warehouse_phone,
    } = req.body || {};

    // No refresh_token here; only the OAuth callback below sets it.
    const update = {};
    if (marketplace_id !== undefined) update.marketplace_id = marketplace_id || "EBAY_AU";
    if (sandbox !== undefined) update.sandbox = !!sandbox;
    if (merchant_location_key !== undefined) update.merchant_location_key = merchant_location_key || null;
    if (fulfillment_policy_id !== undefined) update.fulfillment_policy_id = fulfillment_policy_id || null;
    if (payment_policy_id !== undefined) update.payment_policy_id = payment_policy_id || null;
    if (return_policy_id !== undefined) update.return_policy_id = return_policy_id || null;
    if (warehouse_street !== undefined) update.warehouse_street = warehouse_street || null;
    if (warehouse_city !== undefined) update.warehouse_city = warehouse_city || null;
    if (warehouse_state !== undefined) update.warehouse_state = warehouse_state || null;
    if (warehouse_postcode !== undefined) update.warehouse_postcode = warehouse_postcode || null;
    if (warehouse_country !== undefined) update.warehouse_country = warehouse_country || "AU";
    if (warehouse_phone !== undefined) update.warehouse_phone = warehouse_phone || null;

    if (!Object.keys(update).length) {
      return badRequest(res, "No fields provided to update");
    }

    const settings = await settingsService.upsertSettings(req.tenantId, update);
    return success(res, settings, "eBay settings updated");
  } catch (err) {
    return systemfailure(res, err);
  }
};

// Opaque `wt`, not the tenant _id, so webhook URLs can't be enumerated.
exports.handleWebhookChallenge = async (req, res) => {
  try {
    const { challenge_code, wt } = req.query;
    if (!challenge_code) return badRequest(res, "Missing challenge_code");
    if (!wt) return badRequest(res, "Missing wt");

    const settings = await settingsService.findByWebhookToken(wt);
    if (!settings || !settings.verification_token) return notFound(res, "Webhook not configured");

    // Must match the URL eBay registered for this subscription, byte for byte.
    const endpointUrl = `${req.protocol}://${req.get("host")}/api/v1/ebay/webhook?wt=${wt}`;

    const challengeResponse = webhookService.verifyChallenge(
      challenge_code,
      endpointUrl,
      settings.verification_token,
    );

    return res.status(200).json({ challengeResponse });
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.handleWebhook = async (req, res) => {
  try {
    const { wt } = req.query;
    if (!wt) return badRequest(res, "Missing wt");

    const settings = await settingsService.findByWebhookToken(wt);
    if (!settings || !settings.verification_token) return unauthorized(res, "Webhook not configured");

    const signatureHeader = req.headers["x-ebay-signature"];
    const valid = webhookService.verifySignature(
      req.rawBody,
      signatureHeader,
      settings.verification_token,
    );
    if (!valid) {
      // Diagnostic: eBay may sign with a keyId public key, not our shared secret.
      let decodedPreview = null;
      try {
        decodedPreview = Buffer.from(signatureHeader || "", "base64").toString("utf8").slice(0, 500);
      } catch {
        // signatureHeader wasn't valid base64 — decodedPreview stays null.
      }
      logger.warn("[ebay.controller] Webhook signature verification failed — see decodedPreview for scheme diagnosis", {
        hasSignatureHeader: !!signatureHeader,
        signatureHeaderLength: signatureHeader?.length || 0,
        decodedPreview,
      });
      return unauthorized(res, "Invalid signature");
    }

    const tenant = await tenantService.findTenantById(settings.tenant_id);
    if (!tenant) return notFound(res, "Tenant not found");

    // Respond immediately — eBay retries on non-2xx
    success(res, { received: true });

    webhookService.processNotification(req.body, tenant).catch((err) => {
      logger.error("[ebay.controller] processNotification error", { error: err.message });
    });
  } catch (err) {
    return systemfailure(res, err);
  }
};

// ── Marketplace account deletion (app-wide, set in the eBay portal) ──

function deletionConfigured() {
  return !!(config.ebay.deletionEndpoint && config.ebay.deletionVerificationToken);
}

exports.handleAccountDeletionChallenge = async (req, res) => {
  const { challenge_code } = req.query;
  if (!challenge_code) return badRequest(res, "Missing challenge_code");
  if (!deletionConfigured()) return notFound(res, "Account deletion endpoint not configured");
  // Hashed with the portal URL, not req's host: the proxy may rewrite it.
  const challengeResponse = webhookService.verifyChallenge(
    challenge_code,
    config.ebay.deletionEndpoint,
    config.ebay.deletionVerificationToken,
  );
  return res.status(200).json({ challengeResponse });
};

exports.handleAccountDeletion = async (req, res) => {
  try {
    if (!deletionConfigured()) return notFound(res, "Account deletion endpoint not configured");
    const valid = await webhookService.verifyNotificationSignature(req.rawBody, req.headers["x-ebay-signature"]);
    // 412 is what eBay's own SDK answers for a signature that fails.
    if (!valid) return res.status(412).end();

    // Ack first: eBay sends these for every deleted user and retries non-2xx.
    res.status(204).end();

    const erased = await accountDeletionService.handleDeletionNotification(req.body);
    if (erased) logger.info("[ebay.controller] Erased deleted eBay buyer from orders", { orders: erased });
  } catch (err) {
    logger.error("[ebay.controller] Account deletion failed", { error: err.message });
    if (!res.headersSent) systemfailure(res, err);
  }
};

exports.subscribeWebhook = async (req, res) => {
  try {
    const settings = await settingsService.getSettings(req.tenantId);
    const verificationToken = await settingsService.ensureVerificationToken(req.tenantId);
    const webhookToken = await settingsService.ensureWebhookToken(req.tenantId);

    const endpointUrl =
      req.body?.endpoint_url || `${req.protocol}://${req.get("host")}/api/v1/ebay/webhook?wt=${webhookToken}`;

    const subscriptions = await webhookService.subscribeToTopics(endpointUrl, verificationToken, settings);

    return success(res, { subscriptions, endpoint: endpointUrl }, "Webhook subscriptions registered");
  } catch (err) {
    return systemfailure(res, err);
  }
};

// ── OAuth consent flow ──

// Authenticated; the URL of eBay's hosted consent screen for the dashboard.
exports.getConnectUrl = async (req, res) => {
  try {
    const sandbox = req.query.sandbox === "true";
    const url = oauthService.buildConsentUrl({ tenantId: req.tenantId, sandbox });
    return success(res, { url });
  } catch (err) {
    return systemfailure(res, err);
  }
};

// Public: eBay redirects here after consent; trust is the signed `state`.
exports.oauthCallback = async (req, res) => {
  const dashboardUrl = config.emailBrand.clientUrl;
  const redirect = (params) => res.redirect(`${dashboardUrl}/settings?${new URLSearchParams(params).toString()}`);

  try {
    const { code, state, error: consentError } = req.query;
    if (consentError) return redirect({ ebay_connect: "error", reason: consentError });
    if (!code || !state) return redirect({ ebay_connect: "error", reason: "missing_code_or_state" });

    const { tenantId, sandbox } = oauthService.resolveState(state);
    const refreshToken = await oauthService.exchangeCodeForRefreshToken(code, sandbox);

    let settings = await settingsService.upsertSettings(tenantId, { refresh_token: refreshToken, sandbox });
    ebayApiService.clearTokenCache(tenantId);

    if (!settings.merchant_location_key) {
      settings = await autoFillMerchantLocationKey(tenantId, settings);
    }

    logger.info("[ebay.controller] Tenant connected via OAuth", { tenantId });
    return redirect({ ebay_connect: "success" });
  } catch (err) {
    logger.error("[ebay.controller] oauthCallback error", { error: err.message });
    return redirect({ ebay_connect: "error", reason: "exchange_failed" });
  }
};

// Best-effort fill of the seller's merchant location; never fails the connect.
async function autoFillMerchantLocationKey(tenantId, settings) {
  try {
    const token = await ebayApiService.getAccessToken(settings);
    if (!token) return settings;

    const locations = await ebayApiService.getInventoryLocations(token, settings);
    const key = locations[0]?.merchantLocationKey;
    if (!key) return settings;

    const updated = await settingsService.upsertSettings(tenantId, { merchant_location_key: key });
    logger.info("[ebay.controller] Auto-filled merchant_location_key from eBay", { tenantId, key });
    return updated;
  } catch (err) {
    logger.warn("[ebay.controller] Could not auto-fill merchant_location_key", { tenantId, error: err.message });
    return settings;
  }
}

exports.getCategorySuggestions = async (req, res) => {
  try {
    const q = (req.query.q || "").trim();
    if (!q) return badRequest(res, "Query parameter 'q' is required");
    const settings = await settingsService.getSettings(req.tenantId);
    const result = await catalogService.getCategorySuggestions(q, settings);
    return success(res, result);
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.getConditionPolicies = async (req, res) => {
  try {
    const categoryId = (req.query.categoryId || "").trim();
    if (!categoryId) return badRequest(res, "Query parameter 'categoryId' is required");
    const settings = await settingsService.getSettings(req.tenantId);
    const result = await catalogService.getConditionPolicies(categoryId, settings);
    return success(res, result);
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.getBusinessPolicies = async (req, res) => {
  try {
    const settings = await settingsService.getSettings(req.tenantId);
    const result = await policiesService.getBusinessPolicies(settings);
    return success(res, result);
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.getCategoryAspects = async (req, res) => {
  try {
    const categoryId = (req.query.categoryId || "").trim();
    if (!categoryId) return badRequest(res, "categoryId is required");
    const settings = await settingsService.getSettings(req.tenantId);
    const aspects = await ebayApiService.getItemAspectsForCategory(categoryId, settings.marketplace_id);
    return success(res, { aspects });
  } catch (err) {
    return systemfailure(res, err);
  }
};
