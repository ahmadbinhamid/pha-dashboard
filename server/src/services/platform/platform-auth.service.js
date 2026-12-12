// services/platform/platform-auth.service.js
// Console sign-in: password, then an emailed code, always; no 2FA opt-out.

const crypto = require("crypto");
const config = require("../../config");
const userService = require("../user.service");
// Not destructured, so tests can mock.method() sendOTP at call time.
const emailService = require("../email/email.service");
const { recordAudit } = require("./platform-audit.service");
const { signJwt, verifyJwt } = require("../../utils/auth/jwt");
const { comparePassword, hashPassword } = require("../../utils/auth/crypto");
const { generateOTP, generateOTPExpiry, isOTPExpired, hashOTP } = require("../../utils/auth/otp");
const { httpError } = require("../../utils/http/httpError");
const { fullName, toPublicUser } = require("../../utils/user");
const { USER_ROLE, USER_STATUS } = require("../../constants/user.constants");
const { PLATFORM_AUDIENCE, PLATFORM_AUDIT_ACTION } = require("../../constants/platform.constants");

const OTP_PURPOSE = "platform_otp";
const PENDING_TTL = "10m";
const INVALID_LOGIN = "Invalid email or password";

// Compared against when no account matches, so timing can't reveal one.
let dummyHash = null;
async function burnCompare(password) {
  dummyHash ??= await hashPassword(crypto.randomBytes(16).toString("hex"));
  await comparePassword(password, dummyHash);
}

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

async function sendCode(user) {
  const otp = generateOTP();
  user.otp = hashOTP(otp);
  user.otp_expiry = generateOTPExpiry();
  await userService.saveUser(user);
  await emailService.sendOTP({ to: user.email, name: fullName(user), otp });
}

// `uid`, not `sub`: this token must never pass as a session anywhere.
const pendingTokenFor = (user) => signJwt({ purpose: OTP_PURPOSE, uid: String(user._id) }, { expiresIn: PENDING_TTL });

function readPendingToken(token) {
  try {
    const decoded = verifyJwt(token);
    if (decoded.purpose === OTP_PURPOSE && decoded.uid) return decoded.uid;
  } catch {
    // Expired or forged: same answer either way.
  }
  throw httpError("Your sign-in expired. Please start again.", 401);
}

const sameHash = (a, b) =>
  typeof a === "string" && typeof b === "string" && a.length === b.length &&
  crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));

/** Step 1: checks the password and emails a one-time code. */
async function startLogin({ email, password }, actor) {
  const user = await matchSuperadmin(email, password);
  if (!user) {
    await recordAudit({ actor: { ...actor, email }, action: PLATFORM_AUDIT_ACTION.LOGIN_FAILED });
    throw httpError(INVALID_LOGIN, 401);
  }
  if (user.locked_at) throw httpError("This account has been locked.", 401);
  if (user.status !== USER_STATUS.ACTIVE) throw httpError(INVALID_LOGIN, 401);

  await sendCode(user);
  return { email: user.email, pending_token: pendingTokenFor(user) };
}

async function resendCode(pendingToken) {
  const user = await userService.findUserForAuth(readPendingToken(pendingToken));
  if (!user || user.locked_at || user.role !== USER_ROLE.SUPERADMIN) throw httpError(INVALID_LOGIN, 401);
  await sendCode(user);
  return { email: user.email };
}

/** Step 2: a matching, unexpired code yields a short console session. */
async function verifyLogin({ pending_token, otp }, actor) {
  const user = await userService.findUserByIdWithOtp(readPendingToken(pending_token));
  if (!user || user.role !== USER_ROLE.SUPERADMIN || user.locked_at) throw httpError(INVALID_LOGIN, 401);
  if (!user.otp || isOTPExpired(user.otp_expiry)) throw httpError("That code has expired. Request a new one.", 401);
  if (!sameHash(hashOTP(otp), user.otp)) throw httpError("That code isn't right", 401);

  user.otp = null;
  user.otp_expiry = null;
  await userService.saveUser(user);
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
