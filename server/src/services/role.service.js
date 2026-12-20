// services/role.service.js
// Owns every Role query; each tenant is seeded with protected Admin and Staff.

const Role = require("../models/Role");
const Membership = require("../models/Membership");
const inviteService = require("./invite.service");
const membershipService = require("./membership.service");
const { SYSTEM_ROLE } = require("../constants/access.constants");
const { ALL_PERMISSIONS, unknownPermissions } = require("../config/permissions");
const { ROLE_TEMPLATES } = require("../config/roleTemplates");
const { httpError } = require("../utils/http/httpError");

const ADMIN_DESCRIPTION = "Owner of this organisation, with full access. Cannot be edited or removed.";

// Staff: everything except managing the team; an Admin can narrow it.
const STAFF_DEFAULT_PERMISSIONS = ALL_PERMISSIONS.filter((p) => !p.startsWith("users.") && !p.startsWith("roles."));

const SYSTEM_ROLE_DEFINITIONS = [
  { name: SYSTEM_ROLE.ADMIN, description: ADMIN_DESCRIPTION, permissions: () => ALL_PERMISSIONS },
  {
    name: SYSTEM_ROLE.STAFF,
    description: "Day-to-day work across the store. The Admin can change what Staff can do.",
    permissions: () => STAFF_DEFAULT_PERMISSIONS,
  },
];

function assertPermissionsAreKnown(permissions = []) {
  const unknown = unknownPermissions(permissions);
  if (unknown.length > 0) {
    const err = new Error(`Unknown permission(s): ${unknown.join(", ")}`);
    err.status = 422;
    throw err;
  }
}

/** Seeds a tenant's system roles; idempotent and repairs a missing one. */
async function seedSystemRoles(tenantId) {
  const existing = await Role.find({ tenant_id: tenantId, is_system: true }).lean();
  const byName = new Map(existing.map((r) => [r.name, r]));

  const missing = SYSTEM_ROLE_DEFINITIONS.filter((def) => !byName.has(def.name));
  if (missing.length > 0) {
    const created = await Role.insertMany(
      missing.map((def) => ({
        tenant_id: tenantId,
        name: def.name,
        description: def.description,
        permissions: def.permissions(),
        is_system: true,
      })),
    );
    created.forEach((role) => byName.set(role.name, role.toObject()));
  }

  return Object.fromEntries(byName.entries());
}

/** Adds the predefined roles a tenant lacks (by name); existing ones stay. */
async function seedRoleTemplates(tenantId, keys = ROLE_TEMPLATES.map((t) => t.key)) {
  const wanted = ROLE_TEMPLATES.filter((t) => keys.includes(t.key));
  const taken = new Set(
    (await Role.find({ tenant_id: tenantId, name: { $in: wanted.map((t) => t.name) } }).select("name").lean()).map(
      (r) => r.name,
    ),
  );
  const missing = wanted.filter((t) => !taken.has(t.name));
  if (!missing.length) return [];
  const created = await Role.insertMany(
    missing.map((t) => ({ tenant_id: tenantId, name: t.name, description: t.description, permissions: t.permissions })),
  );
  return created.map((r) => r.toObject());
}

/** One predefined role, added to a tenant that doesn't have it yet. */
async function createRoleFromTemplate(tenantId, templateKey) {
  const template = ROLE_TEMPLATES.find((t) => t.key === templateKey);
  if (!template) throw httpError("Unknown role template", 422);
  const [role] = await seedRoleTemplates(tenantId, [templateKey]);
  if (!role) throw httpError(`This dealer already has a ${template.name} role`, 409);
  return role;
}

/** Admin can do everything, even what was added after its row was saved. */
const withEffectivePermissions = (role) =>
  membershipService.isAdminRole(role) ? { ...role, permissions: [...ALL_PERMISSIONS] } : role;

/** Roles for a tenant, each with how many members currently hold it. */
async function listRoles(tenantId) {
  const [roles, countByRole] = await Promise.all([
    Role.find({ tenant_id: tenantId }).sort({ is_system: -1, name: 1 }).lean(),
    membershipService.countMembersByRole(tenantId),
  ]);

  return roles.map((role) => ({ ...withEffectivePermissions(role), members_count: countByRole.get(String(role._id)) || 0 }));
}

async function getRoleById(roleId, tenantId) {
  const role = await Role.findOne({ _id: roleId, tenant_id: tenantId }).lean();
  return role && withEffectivePermissions(role);
}

/** `held` is what the person making the change can do themselves. */
async function createRole(tenantId, { name, description = null, permissions = [] }, held = ALL_PERMISSIONS) {
  assertPermissionsAreKnown(permissions);
  membershipService.assertWithinGrant(permissions, held);
  const role = await Role.create({ tenant_id: tenantId, name, description, permissions, is_system: false });
  return role.toObject();
}

async function updateRole(roleId, tenantId, { name, description, permissions }, held = ALL_PERMISSIONS) {
  const role = await Role.findOne({ _id: roleId, tenant_id: tenantId });
  if (!role) return null;
  if (role.name === SYSTEM_ROLE.ADMIN) {
    const err = new Error("The Admin role always has full access and can't be edited.");
    err.status = 403;
    throw err;
  }
  // System roles (Staff) keep their name; only permissions are editable.
  if (role.is_system && name !== undefined && name !== role.name) {
    const err = new Error("A built-in role's name can't be changed; edit its permissions instead.");
    err.status = 403;
    throw err;
  }

  if (permissions !== undefined) {
    assertPermissionsAreKnown(permissions);
    // Both ways: adding or removing a permission you lack is refused.
    const changed = [
      ...permissions.filter((p) => !role.permissions.includes(p)),
      ...role.permissions.filter((p) => !permissions.includes(p)),
    ];
    membershipService.assertWithinGrant(changed, held);
    role.permissions = permissions;
  }
  if (name !== undefined) role.name = name;
  if (description !== undefined && !role.is_system) role.description = description;

  await role.save();
  if (permissions !== undefined) await membershipService.reconnectRoleHolders(role._id, tenantId);
  return role.toObject();
}

/** Refused for system roles and roles held by a member or pending invite. */
async function deleteRole(roleId, tenantId) {
  const role = await Role.findOne({ _id: roleId, tenant_id: tenantId });
  if (!role) return null;
  if (role.is_system) {
    const err = new Error("System roles cannot be deleted.");
    err.status = 403;
    throw err;
  }

  const inUse = await Membership.countDocuments({ tenant_id: tenantId, role_id: roleId });
  if (inUse > 0) {
    const err = new Error(`This role is assigned to ${inUse} member${inUse === 1 ? "" : "s"}. Move them to another role first.`);
    err.status = 409;
    throw err;
  }

  if (await inviteService.hasOpenInviteForRole(tenantId, roleId)) {
    const err = new Error("This role is assigned to a pending invitation. Revoke it or reassign it to another role first.");
    err.status = 409;
    throw err;
  }

  await role.deleteOne();
  return role.toObject();
}

module.exports = {
  SYSTEM_ROLE_DEFINITIONS,
  STAFF_DEFAULT_PERMISSIONS,
  seedSystemRoles,
  seedRoleTemplates,
  createRoleFromTemplate,
  listRoles,
  getRoleById,
  createRole,
  updateRole,
  deleteRole,
};
