// middlewares/auth.js

const { unauthorized, forbidden } = require("../utils/http/response");
const { verifyJwt } = require("../utils/auth/jwt");
const { accountBlock } = require("../utils/auth/accountBlock");
const userService = require("../services/user.service");
const tenantService = require("../services/tenant.service");
const membershipService = require("../services/membership.service");
const { scopeForTenant } = require("../services/module-registry.service");
const { applyImpersonation } = require("./impersonationAuth");
const { MEMBERSHIP_STATUS } = require("../constants/access.constants");
const { TENANT_STATUS, TENANT_ERROR_CODE } = require("../constants/tenant.constants");
const { PLATFORM_AUDIENCE, IMPERSONATION_AUDIENCE } = require("../constants/platform.constants");

const ROLES = { superadmin: "superadmin", admin: "admin", user: "user" };

function extractToken(req) {
  const h = req.headers.authorization || "";
  if (h.startsWith("Bearer ")) return h.slice(7).trim();
  const t = req.header("auth-token");
  if (t) return t.trim();
  return null;
}

// Default org suspended and none requested: open the next active one instead.
async function pickActiveMembership(memberships, requestedTenantId) {
  if (requestedTenantId) {
    const active = memberships.find((m) => String(m.tenant_id) === String(requestedTenantId));
    if (!active) return { error: "You don't have access to that organisation" };
    return { membership: active, tenant: await tenantService.findTenantById(active.tenant_id) };
  }
  const preferred = memberships.find((m) => m.is_default) || memberships[0];
  if (!preferred) return {};
  const tenant = await tenantService.findTenantById(preferred.tenant_id);
  if (!tenant || tenant.status === TENANT_STATUS.ACTIVE || memberships.length === 1) {
    return { membership: preferred, tenant };
  }
  const others = memberships.filter((m) => m !== preferred);
  const [fallback] = await tenantService.findActiveTenantsByIds(others.map((m) => m.tenant_id));
  if (!fallback) return { membership: preferred, tenant };
  return { membership: others.find((m) => String(m.tenant_id) === String(fallback._id)), tenant: fallback };
}

const auth =
  (required = true) =>
  async (req, res, next) => {
    try {
      const token = extractToken(req);
      if (!token)
        return required ? unauthorized(res, "Missing Bearer token") : next();

      let decoded;
      try {
        decoded = verifyJwt(token);
      } catch {
        return unauthorized(res, "Invalid or expired token");
      }
      // Console and one-step (purpose) tokens never open tenant routes.
      if (decoded.aud === PLATFORM_AUDIENCE || decoded.purpose) {
        return unauthorized(res, "Invalid or expired token");
      }

      if (decoded.aud === IMPERSONATION_AUDIENCE) {
        const refused = await applyImpersonation(req, res, decoded);
        if (refused) return (refused.status === 401 ? unauthorized : forbidden)(res, refused.message, refused.code);
        req.moduleScope = await scopeForTenant(req.tenant);
        return next();
      }

      // Parallel: both depend only on decoded.sub.
      const [user, memberships] = await Promise.all([
        userService.findUserForAuth(decoded.sub),
        membershipService.listMembershipsForAuth(decoded.sub),
      ]);
      const blocked = accountBlock(user, decoded);
      if (blocked) {
        const reply = blocked.status === 401 ? unauthorized : forbidden;
        return reply(res, blocked.message);
      }

      req.auth = decoded;
      req.user = user;

      // Per request, not from the JWT, so org switches/joins apply immediately.
      const picked = await pickActiveMembership(memberships, req.header("x-tenant-id"));
      if (picked.error) return forbidden(res, picked.error);

      // NOTE: no active membership means no tenant; User.tenant_id grants nothing.
      if (picked.membership) {
        req.membership = picked.membership;
        membershipService.touchLastActive(picked.membership);
        req.tenantId = picked.membership.tenant_id;
        // Full Mongoose doc; SKU/prefix code needs every field.
        req.tenant = picked.tenant;
      }

      if (req.tenantId && !req.tenant) return forbidden(res, "Tenant not found or disabled");
      if (req.tenant && req.tenant.status !== TENANT_STATUS.ACTIVE) {
        return forbidden(
          res,
          "This organisation's account is suspended. Contact support.",
          TENANT_ERROR_CODE.UNAVAILABLE,
        );
      }
      if (req.membership && req.membership.status !== MEMBERSHIP_STATUS.ACTIVE) {
        return forbidden(res, "Your access to this organisation has been suspended");
      }
      if (req.tenant) req.moduleScope = await scopeForTenant(req.tenant);

      return next();
    } catch (err) {
      return next(err);
    }
  };

const IMPERSONATING = "Not available while impersonating a dealer";

// Account roles belong to the real sign-in, never to an impersonation.
const requireRoles =
  (...allowed) =>
  (req, res, next) => {
    const role = req.user?.role;
    if (!role) return unauthorized(res, "Unauthorized");
    if (req.impersonation || !allowed.includes(role)) return forbidden(res, req.impersonation ? IMPERSONATING : "Forbidden");
    return next();
  };

/** The admin's own account (password, 2FA, profile) is off-limits here. */
const notImpersonating = (req, res, next) => (req.impersonation ? forbidden(res, IMPERSONATING) : next());

/** Any of `permissions` in the tenant; membership reloads per request. */
const requirePermission =
  (...permissions) =>
  (req, res, next) => {
    if (!req.user) return unauthorized(res, "Unauthorized");
    // The platform superadmin belongs to no tenant, so has no tenant data here.
    if (!req.tenantId) return forbidden(res, "Select an organisation to continue");
    const granted = membershipService.requestPermissions(req);
    if (permissions.some((p) => granted.includes(p))) return next();
    return forbidden(res, `Missing permission: ${permissions.join(" or ")}`);
  };

const superadmin = requireRoles(ROLES.superadmin);
const admin = requireRoles(ROLES.admin, ROLES.superadmin);
const user = requireRoles(ROLES.user, ROLES.admin, ROLES.superadmin);

/** Integration enabled for the tenant; `key` may be a resolver(req). */
const requireIntegration = (key) => (req, res, next) => {
  if (!req.tenantId) return forbidden(res, "Select an organisation to continue");
  const needed = typeof key === "function" ? key(req) : key;
  if (!needed || req.moduleScope?.integrations?.includes(needed)) return next();
  return forbidden(res, "This integration isn't enabled for your organisation. Contact support to add it.");
};

/** Any active tenant member; Staff included while permissions are off. */
const tenantMember = (req, res, next) => {
  if (!req.user) return unauthorized(res, "Unauthorized");
  // The platform superadmin belongs to no tenant, so has no tenant data here.
  if (!req.tenantId) return forbidden(res, "Select an organisation to continue");
  return next();
};

/** The tenant's Admin (owner): team management and anything else owner-only. */
const tenantAdmin = (req, res, next) => {
  if (!req.user) return unauthorized(res, "Unauthorized");
  if (!req.tenantId) return forbidden(res, "Select an organisation to continue");
  return membershipService.isRequestTenantAdmin(req) ? next() : forbidden(res, "Only an organisation Admin can do this");
};

module.exports = {
  auth,
  extractToken,
  requireRoles,
  requirePermission,
  superadmin,
  admin,
  user,
  tenantMember,
  tenantAdmin,
  requireIntegration,
  notImpersonating,
};
