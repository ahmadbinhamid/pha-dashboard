// services/ebay/ebay.oauth.service.js
// eBay OAuth consent flow: exchanges the returned code for a refresh_token.

const config = require("../../config");
const { exposedError } = require("../../utils/http/httpError");
const { logger } = require("../../loaders/logging");
const { signConnectState } = require("../../utils/auth/connectState");
const { EBAY_SCOPES } = require("../../constants/ebay.constants");
const ebayApiService = require("./ebay.api.service");

const OAUTH_STATE_PURPOSE = "ebay_oauth";

const CONSENT_SCOPES = [
  EBAY_SCOPES.SELL_INVENTORY,
  EBAY_SCOPES.SELL_ACCOUNT,
  EBAY_SCOPES.SELL_FULFILLMENT,
  EBAY_SCOPES.NOTIFICATION_SUBSCRIPTION,
].join(" ");

function authorizeBaseFor(sandbox) {
  return sandbox ? "https://auth.sandbox.ebay.com/oauth2/authorize" : "https://auth.ebay.com/oauth2/authorize";
}

function assertConfigured() {
  if (!config.ebay.clientId || !config.ebay.clientSecret || !config.ebay.redirectUri) {
    throw exposedError(
      "eBay OAuth is not configured — set EBAY_CLIENT_ID, EBAY_CLIENT_SECRET and EBAY_REDIRECT_URI",
    );
  }
}

// `sandbox` rides in the signed state so the callback knows the environment.
function buildConsentUrl({ tenantId, userId, sandbox }) {
  assertConfigured();

  const state = signConnectState(OAUTH_STATE_PURPOSE, { tenantId, userId, sandbox: !!sandbox });

  const params = new URLSearchParams({
    client_id: config.ebay.clientId,
    redirect_uri: config.ebay.redirectUri,
    response_type: "code",
    scope: CONSENT_SCOPES,
    state,
  });

  return `${authorizeBaseFor(sandbox)}?${params.toString()}`;
}

// Authorization-code grant; later calls use the refresh_token grant.
async function exchangeCodeForRefreshToken(code, sandbox) {
  assertConfigured();

  const credentials = Buffer.from(`${config.ebay.clientId}:${config.ebay.clientSecret}`).toString("base64");
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    redirect_uri: config.ebay.redirectUri,
  });

  const res = await fetch(ebayApiService.tokenEndpointFor(sandbox), {
    method: "POST",
    headers: { Authorization: `Basic ${credentials}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });

  if (!res.ok) {
    const text = await res.text();
    logger.error("[ebay.oauth] Code exchange failed", { status: res.status, body: text });
    throw exposedError(`eBay code exchange failed: ${res.status} ${text}`);
  }

  const data = await res.json();
  if (!data.refresh_token) throw exposedError("eBay token response did not include a refresh_token");
  return data.refresh_token;
}

module.exports = { buildConsentUrl, OAUTH_STATE_PURPOSE, exchangeCodeForRefreshToken };
