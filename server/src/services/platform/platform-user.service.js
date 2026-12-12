// services/platform/platform-user.service.js
// Accounts across every tenant: search, lock, sign-out and password resets.

const User = require("../../models/User");
const Tenant = require("../../models/Tenant");
const Membership = require("../../models/Membership");
const userService = require("../user.service");
const { issuePasswordReset } = require("../password-reset.service");
const { recordAudit } = require("./platform-audit.service");
const { httpError } = require("../../utils/http/httpError");
const { escapeRegex } = require("../../utils/regex");
const { PUBLIC_SELECT } = require("../../utils/user");
const { USER_ROLE } = require("../../constants/user.constants");
const { PLATFORM_AUDIT_ACTION } = require("../../constants/platform.constants");

function userFilter({ search, role, tenantId }) {
  const filter = {};
  if (role) filter.role = role;
  if (tenantId) filter.tenant_id = tenantId;
  if (search?.trim()) {
    const re = new RegExp(escapeRegex(search.trim()), "i");
    filter.$or = [{ email: re }, { first_name: re }, { last_name: re }];
  }
  return filter;
}

// One tenant lookup for the whole page.
async function withTenantNames(users) {
  const ids = [...new Set(users.map((u) => String(u.tenant_id)))];
  const tenants = await Tenant.find({ _id: { $in: ids } }).select("name slug status").lean();
  const byId = new Map(tenants.map((t) => [String(t._id), t]));
  return users.map((u) => ({ ...u, tenant: byId.get(String(u.tenant_id)) ?? null }));
}

async function listUsers({ search, role, tenantId, skip, limit }) {
  const filter = userFilter({ search, role, tenantId });
  const [users, total] = await Promise.all([
    User.find(filter).select(PUBLIC_SELECT).sort({ created_at: -1 }).skip(skip).limit(limit).lean(),
    User.countDocuments(filter),
  ]);
  return { items: await withTenantNames(users), total };
}

async function getUserDetail(id) {
  const user = await User.findById(id).select(PUBLIC_SELECT).lean();
  if (!user) throw httpError("User not found", 404);
  const [withTenant] = await withTenantNames([user]);
  const memberships = await Membership.find({ user_id: user._id })
    .populate("tenant_id", "name slug status")
    .populate("role_id", "name")
    .select("tenant_id role_id status is_default joined_at last_active_at")
    .lean();
  return { ...withTenant, memberships };
}

// Superadmins are managed by the seed script only, never from the console.
async function findManageableUser(id) {
  const user = await User.findById(id).lean();
  if (!user) throw httpError("User not found", 404);
  if (user.role === USER_ROLE.SUPERADMIN) throw httpError("Super admin accounts can't be changed here", 403);
  return user;
}

async function setLock(id, { locked, reason = null }, actor) {
  await findManageableUser(id);
  const user = await userService.setUserLock(id, { locked, reason });
  await recordAudit({
    actor,
    action: locked ? PLATFORM_AUDIT_ACTION.USER_LOCK : PLATFORM_AUDIT_ACTION.USER_UNLOCK,
    targetUserId: user._id,
    reason,
    meta: { email: user.email },
  });
  return user;
}

async function revokeUserSessions(id, actor) {
  const user = await findManageableUser(id);
  await userService.revokeSessions(id);
  await recordAudit({
    actor,
    action: PLATFORM_AUDIT_ACTION.USER_REVOKE_SESSIONS,
    targetUserId: user._id,
    meta: { email: user.email },
  });
}

async function sendPasswordReset(id, actor) {
  await findManageableUser(id);
  // issuePasswordReset saves the token, so it needs a hydrated document.
  const user = await User.findById(id);
  await issuePasswordReset(user);
  await recordAudit({
    actor,
    action: PLATFORM_AUDIT_ACTION.USER_PASSWORD_RESET,
    targetUserId: user._id,
    meta: { email: user.email },
  });
}

module.exports = { listUsers, getUserDetail, setLock, revokeUserSessions, sendPasswordReset };
