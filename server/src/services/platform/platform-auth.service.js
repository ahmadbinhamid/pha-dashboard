// services/platform/platform-auth.service.js
// Console sign-in: password, then an emailed code, always; no 2FA opt-out.

const config = require("../../config");
const userService = require("../user.service");
const loginCode = require("../login-code.service");
const { recordAudit } = require("./platform-audit.service");
const { signJwt } = require("../../utils/auth/jwt");
const { comparePassword, burnCompare } = require("../../utils/auth/crypto");
const { httpError } = require("../../utils/http/httpError");
const { fullName, toPublicUser } = require("../../utils/user");
const { USER_ROLE, USER_STATUS, LOGIN_PURPOSE } = require("../../constants/user.constants");
const { PLATFORM_AUDIENCE, PLATFORM_AUDIT_ACTION } = require("../../constants/platform.constants");

const INVALID_LOGIN = "Invalid email or password";

async function matchSuperadmin(email, password) {
  const candidates = (await userService.findAllUsersByEmailWithPassword(email)).filter(
    (u) => u.role === USER_ROLE.SUPERADMIN,
  );
  if (!candidates.length) {
    await burnCompare(password);
    return null;
  }
  for (const user of candidates) {
    if (await comparePassword(password, user.password)) return user;
  }
  return null;
}

const isUsable = (user) =>
  Boolean(user) && user.role === USER_ROLE.SUPERADMIN && !user.locked_at && user.status === USER_STATUS.ACTIVE;

/** The superadmin a pending token names; refused if changed since. */
async function pendingSuperadmin(pendingToken) {
  const user = await userService.findUserForAuth(loginCode.readPendingToken(pendingToken, LOGIN_PURPOSE.PLATFORM));
  if (!isUsable(user)) throw httpError(INVALID_LOGIN, 401);
  return user;
}

/** Step 1: checks the password and emails a one-time code. */
async function startLogin({ email, password }, actor) {
  const user = await matchSuperadmin(email, password);
  if (!user) {
    await recordAudit({ actor: { ...actor, email }, action: PLATFORM_AUDIT_ACTION.LOGIN_FAILED });
    throw httpError(INVALID_LOGIN, 401);
  }
  if (user.locked_at) throw httpError("This account has been locked.", 401);
  if (user.status !== USER_STATUS.ACTIVE) throw httpError(INVALID_LOGIN, 401);

  await loginCode.sendLoginCode(user);
  return { email: user.email, pending_token: loginCode.pendingTokenFor(user, LOGIN_PURPOSE.PLATFORM) };
}

async function resendCode(pendingToken) {
  const user = await pendingSuperadmin(pendingToken);
  await loginCode.sendLoginCode(user);
  return { email: user.email };
}

/** Step 2: a matching, unexpired code yields a short console session. */
async function verifyLogin({ pending_token, otp }, actor) {
  const user = await pendingSuperadmin(pending_token);
  await loginCode.consumeLoginCode(user._id, otp);
  await userService.touchLastLogin(user._id);

  const token = signJwt(
    { sub: String(user._id), role: user.role, email: user.email, name: fullName(user) },
    { audience: PLATFORM_AUDIENCE, expiresIn: config.platform.sessionTtl },
  );
  await recordAudit({ actor: { ...actor, user }, action: PLATFORM_AUDIT_ACTION.LOGIN });
  return { user: toPublicUser(user), token };
}

/** Ends every console and dashboard session this account holds. */
async function signOutEverywhere(user) {
  await userService.revokeSessions(user._id);
}

module.exports = { startLogin, resendCode, verifyLogin, signOutEverywhere };
