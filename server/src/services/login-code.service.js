// services/login-code.service.js
// Emailed sign-in codes; a pending token proves the password step was passed.

const crypto = require("crypto");
const userService = require("./user.service");
// Not destructured, so tests can mock.method() sendOTP at call time.
const emailService = require("./email/email.service");
const { signJwt, verifyJwt } = require("../utils/auth/jwt");
const { generateOTP, generateOTPExpiry, isOTPExpired, hashOTP } = require("../utils/auth/otp");
const { httpError } = require("../utils/http/httpError");
const { fullName } = require("../utils/user");
const { LOGIN_CODE } = require("../constants/user.constants");

const TOO_MANY = "Too many wrong codes. Please try again in 15 minutes.";

const isLockedOut = (user) =>
  Boolean(user.otp_window_at) &&
  Date.now() - user.otp_window_at.getTime() < LOGIN_CODE.WINDOW_MS &&
  user.otp_attempts >= LOGIN_CODE.MAX_ATTEMPTS;

/** Emails a fresh code; a new code never resets the wrong-guess count. */
async function sendLoginCode(user) {
  if (isLockedOut(user)) throw httpError(TOO_MANY, 429);
  const otp = generateOTP();
  await userService.storeLoginCode(user, { hash: hashOTP(otp), expiry: generateOTPExpiry() });
  await emailService.sendOTP({ to: user.email, name: fullName(user), otp });
}

// `uid`, not `sub`: this token must never pass as a session anywhere.
const pendingTokenFor = (user, purpose) =>
  signJwt({ purpose, uid: String(user._id) }, { expiresIn: LOGIN_CODE.PENDING_TTL });

function readPendingToken(token, purpose) {
  try {
    const decoded = verifyJwt(token);
    if (decoded.purpose === purpose && decoded.uid) return decoded.uid;
  } catch {
    // Expired or forged: same answer either way.
  }
  throw httpError("Your sign-in expired. Please start again.", 401);
}

const sameHash = (a, b) =>
  typeof a === "string" && typeof b === "string" && a.length === b.length &&
  crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));

/** Counts the guess before comparing, so parallel guesses can't slip by. */
async function consumeLoginCode(userId, otp) {
  const user = await userService.claimLoginCodeAttempt(userId, LOGIN_CODE.MAX_ATTEMPTS);
  if (!user) {
    const current = await userService.findUserForAuth(userId);
    if (current && isLockedOut(current)) throw httpError(TOO_MANY, 429);
    throw httpError("That code has expired. Request a new one.", 401);
  }
  if (isOTPExpired(user.otp_expiry)) throw httpError("That code has expired. Request a new one.", 401);

  const hash = hashOTP(otp);
  if (!sameHash(hash, user.otp)) throw httpError("That code isn't right", 401);
  // Two requests with the right code: only the first gets a session.
  if (!(await userService.clearLoginCode(userId, hash))) {
    throw httpError("That code has already been used. Request a new one.", 401);
  }
}

module.exports = { sendLoginCode, pendingTokenFor, readPendingToken, consumeLoginCode };
