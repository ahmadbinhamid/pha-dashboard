// services/membership.service.js
// Owns Membership queries; only an ACTIVE membership grants permissions.

const { Types } = require("mongoose");
const Membership = require("../models/Membership");
const { toUploadUrl } = require("../utils/uploadUrl");
const Role = require("../models/Role");
const websocketService = require("./websocket.service");
const {
  SYSTEM_ROLE,
  MEMBERSHIP_STATUS,
  LAST_ACTIVE_THROTTLE_MS,
  OWNER_ACCOUNT_ROLES,
} = require("../constants/access.constants");
const { ALL_PERMISSIONS } = require("../config/permissions");
const { httpError } = require("../utils/http/httpError");
const { maskPermissions, scopeForTenantId } = require("./module-registry.service");

function isAdminRole(role) {
  return role?.name === SYSTEM_ROLE.ADMIN;
}

function toObjectId(id) {
  return typeof id === "string" ? new Types.ObjectId(id) : id;
}

/** Nobody can hand out, or take over, access they don't hold themselves. */
function assertWithinGrant(permissions = [], held = ALL_PERMISSIONS) {
  const missing = permissions.filter((p) => !held.includes(p));
  if (!missing.length) return;
  throw httpError(`You can't manage access you don't have yourself: ${missing.join(", ")}`, 403);
}

/** The members of one organisation, with their user and role resolved. */
async function listMembers(tenantId) {
  const members = await Membership.find({ tenant_id: tenantId })
    .populate("user_id", "first_name last_name email phone profile_image status verified_at last_login_at")
    .populate("role_id", "name description is_system permissions")
    .populate("invited_by", "first_name last_name email")
    .sort({ joined_at: 1 })
    .lean();
  return members.map((m) =>
    m.user_id ? { ...m, user_id: { ...m.user_id, profile_image: toUploadUrl(m.user_id.profile_image) } } : m,
  );
}

/** One person's membership of one organisation, with its role resolved. */
async function getMembership(userId, tenantId) {
  return Membership.findOne({ user_id: userId, tenant_id: tenantId })
    .populate("role_id", "name description is_system permissions")
    .lean();
}

/** A user's active orgs; feeds the org switcher and auth's tenant pick. */
function activeMembershipsQuery(userId) {
  return Membership.find({ user_id: userId, status: MEMBERSHIP_STATUS.ACTIVE })
    .populate("role_id", "name is_system permissions")
    .sort({ is_default: -1, joined_at: 1 })
    .lean();
}

async function listUserMemberships(userId) {
  const memberships = await activeMembershipsQuery(userId).populate("tenant_id", "name company_name slug logo_url status");
  return memberships.map((m) =>
    m.tenant_id ? { ...m, tenant_id: { ...m.tenant_id, logo_url: toUploadUrl(m.tenant_id.logo_url) } } : m,
  );
}

/** Per-request lookup; skips the tenant populate auth loads itself. */
async function listMembershipsForAuth(userId) {
  return activeMembershipsQuery(userId);
}

/** Idempotent; a user's first organisation becomes their default. */
async function addMember({ tenantId, userId, roleId, invitedBy = null }) {
  const existing = await Membership.findOne({ tenant_id: tenantId, user_id: userId });
  if (existing) return existing.toObject();

  const hasDefault = await Membership.exists({ user_id: userId, is_default: true });

  const membership = await Membership.create({
    tenant_id: tenantId,
    user_id: userId,
    role_id: roleId,
    invited_by: invitedBy,
    is_default: !hasDefault,
    joined_at: new Date(),
  });

  return membership.toObject();
}

/** A member the actor may manage: not an Admin, not stronger than them. */
async function findManageableMember(userId, tenantId, adminMessage, { permissions } = {}) {
  const membership = await Membership.findOne({ user_id: userId, tenant_id: tenantId })
    .populate("role_id", "name permissions");
  if (!membership) return null;
  if (isAdminRole(membership.role_id)) throw httpError(adminMessage, 403);
  assertWithinGrant(membership.role_id?.permissions, permissions);
  return membership;
}

/** A role of this tenant that may be given out; the Admin role never is. */
async function assignableRole(tenantId, roleId, heldPermissions) {
  const role = await Role.findOne({ _id: roleId, tenant_id: tenantId }).lean();
  if (!role) throw httpError("That role doesn't belong to this organisation.", 422);
  if (isAdminRole(role)) throw httpError("The Admin role can't be given to someone else.", 422);
  assertWithinGrant(role.permissions, heldPermissions);
  return role;
}

/** Changes someone's role or suspends/restores them; refuses an Admin. */
async function updateMember(userId, tenantId, { roleId, status }, actor = {}) {
  const membership = await findManageableMember(userId, tenantId, "An Admin's access can't be changed.", actor);
  if (!membership) return null;
  if (actor.userId && String(actor.userId) === String(userId)) {
    throw httpError("You can't change your own access.", 403);
  }

  if (roleId !== undefined) {
    membership.role_id = (await assignableRole(tenantId, roleId, actor.permissions))._id;
  }
  if (status !== undefined) membership.status = status;

  await membership.save();
  websocketService.disconnectUser(userId);
  return getMembership(userId, tenantId);
}

/** After a role's permissions change, its holders' sockets rejoin afresh. */
async function reconnectRoleHolders(roleId, tenantId) {
  const holders = await Membership.find({ tenant_id: tenantId, role_id: roleId }).select("user_id").lean();
  for (const { user_id: userId } of holders) websocketService.disconnectUser(userId);
}

/** Removes one membership; the oldest remaining one becomes the default. */
async function removeMember(userId, tenantId, actor = {}) {
  const membership = await findManageableMember(
    userId,
    tenantId,
    "An Admin can't be removed from the organisation.",
    actor,
  );
  if (!membership) return null;

  const wasDefault = membership.is_default;
  await membership.deleteOne();
  websocketService.disconnectUser(userId);

  if (wasDefault) {
    const next = await Membership.findOne({ user_id: userId }).sort({ joined_at: 1 });
    if (next) {
      next.is_default = true;
      await next.save();
    }
  }

  return membership.toObject();
}

/** Point a user's default organisation at one they actually belong to. */
async function setDefaultMembership(userId, tenantId) {
  const target = await Membership.findOne({ user_id: userId, tenant_id: tenantId });
  if (!target) return null;

  await Membership.updateMany({ user_id: userId, is_default: true }, { $set: { is_default: false } });
  target.is_default = true;
  await target.save();
  return target.toObject();
}

/** The user's active membership in a tenant, with role name and permissions. */
function findActiveMembership(userId, tenantId) {
  return Membership.findOne({ user_id: userId, tenant_id: tenantId, status: MEMBERSHIP_STATUS.ACTIVE })
    .populate("role_id", "name permissions")
    .lean();
}

/** Permissions a user holds in a tenant; same rules as a live request. */
async function getPermissions(userId, tenantId) {
  const [membership, moduleScope] = await Promise.all([
    findActiveMembership(userId, tenantId),
    scopeForTenantId(tenantId),
  ]);
  return requestPermissions({ membership, moduleScope });
}

/** Does this user hold `permission` in this organisation right now? */
async function hasPermission(userId, tenantId, permission) {
  return (await getPermissions(userId, tenantId)).includes(permission);
}

// NOTE: legacy owner fallback kept, a test pins it; auth() can't reach it.
function isRequestTenantAdmin({ membership, user, tenantId }) {
  if (membership) return isAdminRole(membership.role_id);
  return Boolean(tenantId) && OWNER_ACCOUNT_ROLES.includes(user?.role);
}

/** Role permissions, unmasked: what may be granted, whatever is enabled. */
function heldPermissions({ membership, user, tenantId }) {
  if (isRequestTenantAdmin({ membership, user, tenantId })) return ALL_PERMISSIONS;
  return membership?.status === MEMBERSHIP_STATUS.ACTIVE ? membership.role_id?.permissions ?? [] : [];
}

/** What the request may use: held permissions less disabled modules. */
function requestPermissions(req) {
  return maskPermissions(heldPermissions(req), req.moduleScope);
}

/** Active members who hold `permission` here (Admins always do). */
async function listUsersWithPermission(tenantId, permission) {
  const members = await Membership.find({ tenant_id: tenantId, status: MEMBERSHIP_STATUS.ACTIVE })
    .populate("role_id", "name permissions")
    .populate("user_id", "first_name last_name email")
    .lean();
  return members
    .filter((m) => m.user_id && (isAdminRole(m.role_id) || m.role_id?.permissions?.includes(permission)))
    .map((m) => ({ _id: m.user_id._id, first_name: m.user_id.first_name, last_name: m.user_id.last_name, email: m.user_id.email }));
}

/** Whether the user is an active Admin (owner) of this tenant. */
async function isTenantAdmin(userId, tenantId) {
  return isAdminRole((await findActiveMembership(userId, tenantId))?.role_id);
}

/** Stamps "last active" off the request path, at most once per window. */
function touchLastActive(membership) {
  const last = membership.last_active_at ? new Date(membership.last_active_at).getTime() : 0;
  if (Date.now() - last < LAST_ACTIVE_THROTTLE_MS) return;
  Membership.updateOne({ _id: membership._id }, { $set: { last_active_at: new Date() } }).catch((err) =>
    console.error("touchLastActive failed:", err.message),
  );
}

/** How many people hold each role in a tenant — used by the roles table. */
async function countMembersByRole(tenantId) {
  const rows = await Membership.aggregate([
    { $match: { tenant_id: toObjectId(tenantId), deleted_at: null } },
    { $group: { _id: "$role_id", count: { $sum: 1 } } },
  ]);
  return new Map(rows.map((r) => [String(r._id), r.count]));
}

module.exports = {
  assertWithinGrant,
  assignableRole,
  listUsersWithPermission,
  listMembers,
  getMembership,
  listUserMemberships,
  listMembershipsForAuth,
  addMember,
  updateMember,
  removeMember,
  reconnectRoleHolders,
  setDefaultMembership,
  getPermissions,
  hasPermission,
  isAdminRole,
  isTenantAdmin,
  isRequestTenantAdmin,
  requestPermissions,
  heldPermissions,
  touchLastActive,
  countMembersByRole,
};
