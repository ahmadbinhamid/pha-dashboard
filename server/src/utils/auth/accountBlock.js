// utils/auth/accountBlock.js
// Why a signed token may no longer be used, shared by HTTP and sockets.

const { USER_STATUS } = require("../../constants/user.constants");

// iat is whole seconds; a token from the revoking second itself is refused.
function isSessionRevoked(user, decoded) {
  if (!user.sessions_revoked_at) return false;
  return decoded.iat * 1000 <= user.sessions_revoked_at.getTime();
}

/** Shared account checks for tenant and platform tokens; null when fine. */
function accountBlock(user, decoded) {
  if (!user) return { status: 403, message: "Account not found or disabled" };
  if (user.locked_at) return { status: 403, message: "This account has been locked. Contact support." };
  if (user.status !== USER_STATUS.ACTIVE) return { status: 401, message: "This account is not active" };
  if (isSessionRevoked(user, decoded)) return { status: 401, message: "Session ended, please sign in again" };
  return null;
}

module.exports = { accountBlock };
