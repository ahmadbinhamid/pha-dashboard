// middlewares/platformAuth.js
// Guards for /platform: console token, superadmin role, IP allowlist.

const config = require("../config");
const { unauthorized, forbidden } = require("../utils/http/response");
const { verifyJwt } = require("../utils/auth/jwt");
const { comparePassword } = require("../utils/auth/crypto");
const userService = require("../services/user.service");
const { extractToken } = require("./auth");
const { accountBlock } = require("../utils/auth/accountBlock");
const { USER_ROLE } = require("../constants/user.constants");
const { PLATFORM_AUDIENCE } = require("../constants/platform.constants");
const { normaliseIp } = require("../utils/platformRequest");

/** Empty PLATFORM_ALLOWED_IPS allows any address; set it in production. */
function platformIpAllowlist(req, res, next) {
  const allowed = config.platform.allowedIps;
  if (!allowed.length || allowed.includes(normaliseIp(req.ip))) return next();
  return forbidden(res, "This network isn't allowed to use the platform console");
}

/** Only a console token (aud=platform) held by an unlocked superadmin. */
async function platformAuth(req, res, next) {
  try {
    const token = extractToken(req);
    if (!token) return unauthorized(res, "Missing Bearer token");

    let decoded;
    try {
      decoded = verifyJwt(token, { audience: PLATFORM_AUDIENCE });
    } catch {
      return unauthorized(res, "Invalid or expired token");
    }

    const user = await userService.findUserForAuth(decoded.sub);
    const blocked = accountBlock(user, decoded);
    if (blocked) return unauthorized(res, blocked.message);
    if (user.role !== USER_ROLE.SUPERADMIN) return unauthorized(res, "Invalid or expired token");

    req.auth = decoded;
    req.user = user;
    return next();
  } catch (err) {
    return next(err);
  }
}

// 403, not 401: the console signs out on any 401.
async function confirmPassword(req, res, next) {
  try {
    const password = req.body?.confirm_password;
    if (typeof password !== "string" || !password) {
      return forbidden(res, "Enter your password to confirm this action");
    }
    const user = await userService.findUserByIdWithPassword(req.user._id);
    if (!user || !(await comparePassword(password, user.password))) {
      return forbidden(res, "Password is incorrect");
    }
    delete req.body.confirm_password;
    return next();
  } catch (err) {
    return next(err);
  }
}

module.exports = { platformAuth, platformIpAllowlist, confirmPassword };
