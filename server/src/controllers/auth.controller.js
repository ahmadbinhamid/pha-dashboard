// controllers/auth.controller.js
// Dashboard sign-up, sign-in (with optional emailed code) and passwords.

const {
  findUserByEmail,
  findUserForAuth,
  findAllUsersByEmailWithPassword,
  findAllUsersByEmail,
  findUserAmongIdsForTenant,
  findUserByIdWithPassword,
  findUserByResetToken,
  saveUser,
  setPassword,
  touchLastLogin,
} = require("../services/user.service");
const loginCode = require("../services/login-code.service");
const { comparePassword, burnCompare } = require("../utils/auth/crypto");
const { signJwt, verifyJwt } = require("../utils/auth/jwt");
const {
  isResetTokenExpired,
  isValidResetTokenFormat,
  hashResetToken,
  verifyResetToken,
} = require("../utils/auth/passwordReset");
const { issuePasswordReset } = require("../services/password-reset.service");
const {
  success,
  badRequest,
  unauthorized,
  systemfailure,
  requestConflict,
} = require("../utils/http/response");
const { accountVerified } = require("../services/email/email.service");
const { httpError } = require("../utils/http/httpError");
const { toPublicUser, fullName } = require("../utils/user");
const { USER_STATUS, LOGIN_PURPOSE } = require("../constants/user.constants");
const { logger } = require("../loaders/logging");
const tenantService = require("../services/tenant.service");

// Signup: a new tenant plus its active admin; teammates join by invite only.
exports.registerTenant = async (req, res) => {
  try {
    const { company_name, first_name, last_name, email, password } = req.body || {};

    const { tenant, user } = await tenantService.registerTenantWithAdmin({
      company_name,
      first_name,
      last_name,
      email,
      password,
    });

    const token = signJwt({
      sub: user._id.toString(),
      role: user.role,
      tenant_id: tenant._id.toString(),
      email: user.email,
      name: fullName(user),
    });

    return success(res, toPublicUser(user), "Account created", token);
  } catch (err) {
    if (err.code === 11000) return requestConflict(res, "That email or company name is already in use");
    if (err.status) return badRequest(res, err.message);
    return systemfailure(res, err);
  }
};

const LOCKED_MESSAGE = "This account has been locked. Contact support.";

function issueLoginToken(user) {
  void touchLastLogin(user._id);
  return signJwt({
    sub: user._id.toString(),
    role: user.role,
    tenant_id: user.tenant_id?.toString() || null,
    email: user.email,
    name: fullName(user),
  });
}

// 2FA defers the token to verifyOTP; everyone else logs straight in.
async function maybeIssueOtpOrToken(res, user) {
  if (user.two_factor_enabled) {
    await loginCode.sendLoginCode(user);
    return success(
      res,
      { email: user.email, pending_token: loginCode.pendingTokenFor(user, LOGIN_PURPOSE.DASHBOARD) },
      "OTP sent to your email. Please verify to complete login.",
    );
  }

  return success(res, toPublicUser(user), "Login successful", issueLoginToken(user));
}

/** The account a pending token names, unless locked or disabled since. */
async function pendingUser(pendingToken) {
  const user = await findUserForAuth(loginCode.readPendingToken(pendingToken, LOGIN_PURPOSE.DASHBOARD));
  if (!user || user.locked_at || user.status !== USER_STATUS.ACTIVE) {
    throw httpError("Your sign-in expired. Please start again.", 401);
  }
  return user;
}

// Emails repeat across tenants: check every match, then let them pick one.
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body || {};

    const candidates = await findAllUsersByEmailWithPassword(email);
    if (!candidates.length) {
      await burnCompare(password);
      return unauthorized(res, "Invalid email or password");
    }

    const checks = await Promise.all(
      candidates.map(async (user) => ({ user, ok: await comparePassword(password, user.password) })),
    );
    const matched = checks.filter((c) => c.ok).map((c) => c.user);
    if (!matched.length) return unauthorized(res, "Invalid email or password");

    const unlocked = matched.filter((user) => !user.locked_at);
    if (!unlocked.length) return unauthorized(res, LOCKED_MESSAGE);

    const active = unlocked.filter((user) => user.status === USER_STATUS.ACTIVE);
    if (!active.length) {
      return unauthorized(
        res,
        "Account not verified. Please contact your administrator.",
      );
    }

    if (active.length === 1) {
      return await maybeIssueOtpOrToken(res, active[0]);
    }

    const tenants = await tenantService.findTenantsByIds(active.map((u) => u.tenant_id));
    const tenantById = new Map(tenants.map((t) => [t._id.toString(), t]));

    // Grants nothing: proof the credentials matched exactly these accounts.
    const pendingToken = signJwt(
      { purpose: LOGIN_PURPOSE.ORG_SELECTION, email, user_ids: active.map((u) => u._id.toString()) },
      { expiresIn: "10m" },
    );

    return success(
      res,
      {
        requires_org_selection: true,
        pending_token: pendingToken,
        organizations: active.map((u) => ({
          tenant_id: u.tenant_id.toString(),
          tenant_name: tenantById.get(u.tenant_id.toString())?.name ?? null,
          tenant_slug: tenantById.get(u.tenant_id.toString())?.slug ?? null,
        })),
      },
      "Multiple organizations found for this account — select one to continue.",
    );
  } catch (err) {
    return systemfailure(res, err);
  }
};

// Trusts tenant_id only from the pending_token's user_ids; no password recheck.
exports.selectOrganization = async (req, res) => {
  try {
    const { pending_token, tenant_id } = req.body || {};

    let decoded;
    try {
      decoded = verifyJwt(pending_token);
    } catch {
      return unauthorized(res, "Selection expired — please log in again.");
    }
    if (decoded.purpose !== LOGIN_PURPOSE.ORG_SELECTION) {
      return unauthorized(res, "Invalid selection token.");
    }

    const user = await findUserAmongIdsForTenant(decoded.user_ids, tenant_id);
    if (!user) return unauthorized(res, "That organization is not available for this account.");
    if (user.locked_at) return unauthorized(res, LOCKED_MESSAGE);

    if (user.status !== USER_STATUS.ACTIVE) {
      return unauthorized(
        res,
        "Account not verified. Please contact your administrator.",
      );
    }

    return await maybeIssueOtpOrToken(res, user);
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.verifyOTP = async (req, res) => {
  try {
    const { pending_token, otp } = req.body;
    const user = await pendingUser(pending_token);
    await loginCode.consumeLoginCode(user._id, otp);
    return success(res, toPublicUser(user), "Login successful", issueLoginToken(user));
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.verifyAccount = async (req, res) => {
  try {
    const { email, status } = req.body || {};

    // NOTE: platform superadmin may lack a membership; keep its own-tenant scope.
    const user = await findUserByEmail(email, req.tenantId ?? req.user.tenant_id);
    if (!user) return unauthorized(res, "Invalid email");

    user.status = status;
    user.verified_at = status === USER_STATUS.ACTIVE ? new Date() : null;
    await saveUser(user);

    if (status === USER_STATUS.ACTIVE) {
      await accountVerified({
        to: user.email,
        name: fullName(user),
        verifiedDate: user.verified_at.toLocaleDateString("en-US", {
          year: "numeric",
          month: "long",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }),
      });
    }

    const msg =
      status === USER_STATUS.ACTIVE
        ? "Account verified successfully"
        : "Account marked as not verified";
    return success(res, toPublicUser(user), msg);
  } catch (err) {
    return systemfailure(res, err);
  }
};

// One reset link per matching account; no password here to narrow them down.
exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body || {};
    const genericMessage = "If an account with that email exists, a password reset link has been sent.";

    const users = await findAllUsersByEmail(email);
    const active = users.filter((user) => user.status === USER_STATUS.ACTIVE);
    // Not awaited: a slow reply would reveal that the account exists.
    void Promise.all(active.map(issuePasswordReset)).catch((err) =>
      logger.error({ message: err.message, type: "passwordReset" }),
    );

    return success(res, null, genericMessage);
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.resetPassword = async (req, res) => {
  try {
    const { token, new_password } = req.body || {};

    if (!isValidResetTokenFormat(token)) {
      return badRequest(res, "Invalid or expired reset token.");
    }

    const user = await findUserByResetToken(hashResetToken(token));

    if (!user) {
      return badRequest(res, "Invalid or expired reset token.");
    }

    if (isResetTokenExpired(user.password_reset_expiry)) {
      user.password_reset_token = null;
      user.password_reset_expiry = null;
      await saveUser(user);
      return badRequest(
        res,
        "Reset token has expired. Please request a new password reset.",
      );
    }

    if (!verifyResetToken(token, user.password_reset_token)) {
      return badRequest(res, "Invalid or expired reset token.");
    }

    await setPassword(user, new_password);

    return success(
      res,
      null,
      "Password reset successfully. You can now log in with your new password.",
    );
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.changePassword = async (req, res) => {
  try {
    const { current_password, new_password } = req.body || {};
    const userId = req.user?._id;

    if (!userId) return unauthorized(res, "Unauthorized");

    const user = await findUserByIdWithPassword(userId);
    if (!user) return unauthorized(res, "Unauthorized");

    // 400, not 401: the frontend force-logs-out on any 401.
    const ok = await comparePassword(current_password, user.password);
    if (!ok) return badRequest(res, "Current password is incorrect");

    await setPassword(user, new_password, { keepNewSession: true });

    // Other devices are signed out; this one continues on a fresh token.
    return success(res, null, "Password changed", issueLoginToken(user));
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.resendOTP = async (req, res) => {
  try {
    const user = await pendingUser(req.body.pending_token);
    await loginCode.sendLoginCode(user);
    return success(res, { email: user.email }, "OTP resent to your email.");
  } catch (err) {
    return systemfailure(res, err);
  }
};
