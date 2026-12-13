// services/socket-auth.service.js
// Who a socket belongs to; same account checks as an HTTP request.

const userService = require("./user.service");
const { verifyJwt } = require("../utils/auth/jwt");
const { accountBlock } = require("../utils/auth/accountBlock");
const { PLATFORM_AUDIENCE } = require("../constants/platform.constants");

/** Token claims of a live staff session, or null to stay anonymous. */
async function identifySocket(token) {
  if (!token) return null;
  let decoded;
  try {
    decoded = verifyJwt(token);
  } catch {
    return null;
  }
  // Console and one-step (purpose) tokens are never a staff identity.
  if (decoded.aud === PLATFORM_AUDIENCE || decoded.purpose) return null;
  const user = await userService.findUserForAuth(decoded.sub);
  return accountBlock(user, decoded) ? null : decoded;
}

module.exports = { identifySocket };
