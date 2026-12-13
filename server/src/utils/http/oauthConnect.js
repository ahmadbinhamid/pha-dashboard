// utils/http/oauthConnect.js
// Shared marketplace sign-in handlers: relay the redirect, then finish it.

const config = require("../../config");
const { logger } = require("../../loaders/logging");
const { success } = require("./response");
const { CONNECT_ERROR_REASON, readConnectState, assertStartedBy, connectErrorReason } = require("../auth/connectState");

function logFailure(platform, step, err) {
  logger.error(`[${platform}.oauth] ${step} failed`, {
    error: err.message,
    cause: err.cause ? String(err.cause) : undefined,
    code: err.code,
  });
}

/** Public redirect target: stores nothing, hands the code to the dashboard. */
function relayCallback(platform, purpose) {
  const param = `${platform}_connect`;
  const page = (query, secret) => {
    const hash = secret ? `#${new URLSearchParams(secret)}` : "";
    return `${config.emailBrand.clientUrl}/settings/integrations/${platform}?${new URLSearchParams(query)}${hash}`;
  };
  return async (req, res) => {
    const { code, state, error: consentError } = req.query;
    const fail = (reason) => res.redirect(page({ [param]: "error", reason }));
    if (consentError) return fail(String(consentError));
    if (typeof code !== "string" || typeof state !== "string") return fail(CONNECT_ERROR_REASON.MISSING);
    try {
      readConnectState(state, purpose);
    } catch (err) {
      logFailure(platform, "callback", err);
      return fail(connectErrorReason(err));
    }
    // A fragment never reaches server logs or the Referer header.
    return res.redirect(page({ [param]: "finish" }, { code, state }));
  };
}

/** Signed-in step: only whoever started the sign-in may store its token. */
function finishConnect(platform, purpose, connect) {
  return async (req, res) => {
    try {
      const { code, state } = req.body;
      const payload = readConnectState(state, purpose);
      assertStartedBy(payload, { tenantId: req.tenantId, userId: req.user._id });
      return success(res, { result: await connect(req.tenantId, code, payload) });
    } catch (err) {
      logFailure(platform, "finish", err);
      const reason = connectErrorReason(err);
      const message = err.reason ? err.message : "The sign-in couldn't be completed. Please start it again.";
      return res.status(err.status === 403 ? 403 : 400).json({ status: "Fail", systemfailure: false, message, reason, data: null });
    }
  };
}

module.exports = { relayCallback, finishConnect };
