// utils/auth/connectState.js
// Signed state for marketplace sign-in, tied to the store and staff member.

const { signJwt, verifyJwt } = require("./jwt");
const { httpError, exposedError } = require("../http/httpError");

const STATE_TTL = "10m";

const CONNECT_ERROR_REASON = Object.freeze({
  STATE_EXPIRED: "state_expired",
  WRONG_SESSION: "wrong_session",
  EXCHANGE_FAILED: "exchange_failed",
  MISSING: "missing_code_or_state",
});

function signConnectState(purpose, { tenantId, userId, ...extra }) {
  return signJwt({ ...extra, tenant_id: String(tenantId), user_id: String(userId), purpose }, { expiresIn: STATE_TTL });
}

/** The state's payload; throws when forged, expired or for another flow. */
function readConnectState(state, purpose) {
  if (!state) throw exposedError("Missing OAuth state");
  const payload = verifyJwt(state);
  if (payload.purpose !== purpose) throw exposedError("Invalid OAuth state");
  return payload;
}

// Without this, a shared consent link could link someone else's account.
function assertStartedBy(payload, { tenantId, userId }) {
  if (payload.tenant_id === String(tenantId) && payload.user_id === String(userId)) return;
  throw httpError("This sign-in was started by someone else or in another store. Start it again from here.", 403, {
    reason: CONNECT_ERROR_REASON.WRONG_SESSION,
  });
}

function connectErrorReason(err) {
  if (err.name === "TokenExpiredError") return CONNECT_ERROR_REASON.STATE_EXPIRED;
  return err.reason ?? CONNECT_ERROR_REASON.EXCHANGE_FAILED;
}

module.exports = { CONNECT_ERROR_REASON, signConnectState, readConnectState, assertStartedBy, connectErrorReason };
