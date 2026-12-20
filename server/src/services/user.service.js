// services/user.service.js

const User = require("../models/User");
const pushService = require("./push.service");
const websocketService = require("./websocket.service");
const { PUBLIC_SELECT } = require("../utils/user");
const { LOGIN_CODE, USER_ROLE, USER_STATUS } = require("../constants/user.constants");

async function getPublicUserById(id) {
  return User.findById(id).select(PUBLIC_SELECT);
}

/** Everything but the password; auth middleware attaches it as req.user. */
async function findUserForAuth(id) {
  return User.findById(id).select("-password");
}

async function updateUserProfile(id, { first_name, last_name }) {
  return User.findByIdAndUpdate(
    id,
    { first_name, last_name },
    { returnDocument: "after", runValidators: true, select: PUBLIC_SELECT },
  );
}

async function setTwoFactorEnabled(id, enabled) {
  return User.findByIdAndUpdate(
    id,
    { two_factor_enabled: enabled },
    { returnDocument: "after", runValidators: true, select: PUBLIC_SELECT },
  );
}

// ── Auth-related lookups ──

// tenantId is set at registration; login/reset look up by email alone.
async function findUserByEmail(email, tenantId = null) {
  const filter = { email };
  if (tenantId) filter.tenant_id = tenantId;
  return User.findOne(filter);
}

async function createUser(data) {
  return User.create(data);
}

// Email is unique per tenant only, so one person may have several accounts.
async function findAllUsersByEmailWithPassword(email) {
  return User.find({ email }).select("+password");
}

// Every account for the email; forgotPassword sends one reset link each.
async function findAllUsersByEmail(email) {
  return User.find({ email });
}

// `userIds` are password-verified; confirms the chosen tenant matches one.
async function findUserAmongIdsForTenant(userIds, tenantId) {
  return User.findOne({ _id: { $in: userIds }, tenant_id: tenantId });
}

// ── Emailed sign-in codes ──

/** Saves a new code; only a stale guess window starts over. */
async function storeLoginCode(user, { hash, expiry }) {
  const now = new Date();
  const windowOpen = user.otp_window_at && now - user.otp_window_at < LOGIN_CODE.WINDOW_MS;
  await User.updateOne(
    { _id: user._id },
    {
      $set: {
        otp: hash,
        otp_expiry: expiry,
        ...(!windowOpen && { otp_attempts: 0, otp_window_at: now }),
      },
    },
  );
}

/** Atomically spends one guess; null when no code is live or none are left. */
async function claimLoginCodeAttempt(id, maxAttempts) {
  return User.findOneAndUpdate(
    { _id: id, otp: { $type: "string" }, otp_attempts: { $not: { $gte: maxAttempts } } },
    { $inc: { otp_attempts: 1 } },
    { returnDocument: "after" },
  ).select("+otp");
}

/** True for the one caller that consumed this code. */
async function clearLoginCode(id, hash) {
  const result = await User.updateOne(
    { _id: id, otp: hash },
    { $set: { otp: null, otp_expiry: null, otp_attempts: 0, otp_window_at: null } },
  );
  return result.modifiedCount === 1;
}

async function findUserByResetToken(hashedToken) {
  return User.findOne({ password_reset_token: hashedToken }).select(
    "+password_reset_token",
  );
}

async function findUserByIdWithPassword(id) {
  return User.findById(id).select("+password");
}

// Best-effort: a failed write must never fail the login itself.
async function touchLastLogin(id) {
  try {
    await User.updateOne({ _id: id }, { $set: { last_login_at: new Date() } });
  } catch {
    // Display-only field.
  }
}

// Push devices and open sockets would otherwise outlive the session.
async function dropLiveAccess(id) {
  websocketService.disconnectUser(id);
  await pushService.removeUserDevices(id);
}

/** Every token issued before now stops working on its next request. */
async function revokeSessions(id) {
  const result = await User.updateOne({ _id: id }, { $set: { sessions_revoked_at: new Date() } });
  await dropLiveAccess(id);
  return result;
}

/** Ends old sessions; keepNewSession spares a token signed right after. */
async function setPassword(user, password, { keepNewSession = false } = {}) {
  const now = Date.now();
  user.password = password;
  user.password_reset_token = null;
  user.password_reset_expiry = null;
  user.sessions_revoked_at = new Date(keepNewSession ? Math.floor(now / 1000) * 1000 - 1 : now);
  await user.save();
  await dropLiveAccess(user._id);
}

// Locking also ends live sessions; unlocking leaves them ended.
async function setUserLock(id, { locked, reason = null }) {
  const now = new Date();
  const update = locked
    ? { locked_at: now, locked_reason: reason, sessions_revoked_at: now }
    : { locked_at: null, locked_reason: null };
  const user = await User.findByIdAndUpdate(id, { $set: update }, { returnDocument: "after", select: PUBLIC_SELECT }).lean();
  if (locked) await dropLiveAccess(id);
  return user;
}

async function saveUser(user) {
  return user.save();
}

/** Where platform alerts go when no recipients are configured. */
async function listSuperadminEmails() {
  const admins = await User.find({ role: USER_ROLE.SUPERADMIN, status: USER_STATUS.ACTIVE, locked_at: null })
    .select("email")
    .lean();
  return [...new Set(admins.map((a) => a.email))];
}

// Seeding relies on the per-tenant unique email index existing.
async function syncUserIndexes() {
  return User.syncIndexes();
}

module.exports = {
  listSuperadminEmails,
  syncUserIndexes,
  findUserForAuth,
  getPublicUserById,
  updateUserProfile,
  setTwoFactorEnabled,
  findUserByEmail,
  createUser,
  findAllUsersByEmailWithPassword,
  findAllUsersByEmail,
  findUserAmongIdsForTenant,
  storeLoginCode,
  claimLoginCodeAttempt,
  clearLoginCode,
  findUserByResetToken,
  findUserByIdWithPassword,
  saveUser,
  setPassword,
  touchLastLogin,
  revokeSessions,
  setUserLock,
};
