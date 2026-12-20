// middlewares/impersonationAuth.js
// auth()'s path for a super admin's impersonation token.

const userService = require("../services/user.service");
const tenantService = require("../services/tenant.service");
const impersonation = require("../services/platform/impersonation.service");
const { accountBlock } = require("../utils/auth/accountBlock");
const { actorOf } = require("../utils/platformRequest");
const { ALL_PERMISSIONS } = require("../config/permissions");
const { SYSTEM_ROLE, MEMBERSHIP_STATUS } = require("../constants/access.constants");
const { USER_ROLE } = require("../constants/user.constants");
const { TENANT_STATUS, TENANT_ERROR_CODE } = require("../constants/tenant.constants");

const WRITE_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);
const ENDED = "Impersonation session ended. Start a new one from the admin console.";

// The tenant's Admin rights, held by the session, never by a real membership.
function sessionMembership(session) {
  return {
    _id: null,
    tenant_id: session.tenant_id,
    user_id: session.actor_id,
    role_id: { name: SYSTEM_ROLE.ADMIN, is_system: true, permissions: ALL_PERMISSIONS },
    status: MEMBERSHIP_STATUS.ACTIVE,
  };
}

// Logged after the response, so the entry records what actually happened.
function auditWrites(req, res, session) {
  if (!WRITE_METHODS.has(req.method)) return;
  const body = req.body;
  res.on("finish", () => {
    void impersonation.recordSessionWrite(session, actorOf(req), {
      method: req.method,
      path: req.originalUrl.split("?")[0],
      status: res.statusCode,
      body,
    });
  });
}

/** Fills req for a live session; returns why it was refused, else null. */
async function applyImpersonation(req, res, decoded) {
  const [user, session] = await Promise.all([
    userService.findUserForAuth(decoded.sub),
    impersonation.findLiveSession(decoded),
  ]);
  const blocked = accountBlock(user, decoded);
  if (blocked) return blocked;
  if (user.role !== USER_ROLE.SUPERADMIN || !session) return { status: 401, message: ENDED };

  const tenant = await tenantService.findTenantById(session.tenant_id);
  if (!tenant || tenant.status !== TENANT_STATUS.ACTIVE) {
    return { status: 403, message: "This dealer is not active.", code: TENANT_ERROR_CODE.UNAVAILABLE };
  }

  req.auth = decoded;
  req.user = user;
  req.impersonation = session;
  req.membership = sessionMembership(session);
  req.tenantId = tenant._id;
  req.tenant = tenant;
  auditWrites(req, res, session);
  return null;
}

module.exports = { applyImpersonation };
