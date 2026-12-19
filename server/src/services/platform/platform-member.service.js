// services/platform/platform-member.service.js
// A dealer's users and roles, managed from the console with full rights.

const Tenant = require("../../models/Tenant");
const membershipService = require("../membership.service");
const inviteService = require("../invite.service");
const roleService = require("../role.service");
const userService = require("../user.service");
const { deliverInvite, deliverResend } = require("../invite-mail.service");
const { recordAudit } = require("./platform-audit.service");
const { getSettings } = require("./platform-settings.service");
const { changedFields } = require("../../utils/auditValues");
const { httpError } = require("../../utils/http/httpError");
const { ALL_PERMISSIONS } = require("../../config/permissions");
const { ROLE_TEMPLATES } = require("../../config/roleTemplates");
const { INVITE_STATUS } = require("../../constants/access.constants");
const { PLATFORM_AUDIT_ACTION, AUDIT_TARGET } = require("../../constants/platform.constants");

// The console holds every permission, so no grant check ever narrows it.
const PLATFORM_ACTOR = Object.freeze({ permissions: ALL_PERMISSIONS });
const ROLE_FIELDS = ["name", "description", "permissions"];

async function tenantOr404(tenantId) {
  const tenant = await Tenant.findById(tenantId).select("name").lean();
  if (!tenant) throw httpError("Dealer not found", 404);
  return tenant;
}

const userTarget = (user, email) => ({
  type: AUDIT_TARGET.USER,
  id: user?._id ? String(user._id) : null,
  label: email ?? user?.email ?? null,
});
const roleTarget = (role) => ({ type: AUDIT_TARGET.ROLE, id: String(role._id), label: role.name });
const memberView = (m) => ({ role: m?.role_id?.name ?? null, status: m?.status ?? null });

// ── Users ──

async function listDealerTeam(tenantId) {
  await tenantOr404(tenantId);
  const [members, invitations] = await Promise.all([
    membershipService.listMembers(tenantId),
    inviteService.listInvitations(tenantId, { status: INVITE_STATUS.PENDING }),
  ]);
  return { members, invitations };
}

async function inviteDealerMember(tenantId, { first_name, last_name, email, role_id }, actor) {
  const tenant = await tenantOr404(tenantId);
  const { activation_link_hours: expiresInHours } = await getSettings();
  const result = await inviteService.inviteUser({
    tenantId,
    firstName: first_name,
    lastName: last_name,
    email,
    roleId: role_id || null,
    invitedBy: actor.user._id,
    held: ALL_PERMISSIONS,
    expiryHours: expiresInHours,
  });
  // The console team isn't named in dealer emails; inviter stays blank.
  await deliverInvite(result, { tenantId, firstName: first_name, inviter: null, expiresInHours });
  await recordAudit({
    actor,
    action: PLATFORM_AUDIT_ACTION.MEMBER_INVITE,
    tenant,
    targetUserId: result.user?._id ?? null,
    target: userTarget(result.user, result.invitation.email),
    after: { email: result.invitation.email, role: result.invitation.role_id?.name ?? null, mode: result.mode },
  });
  return { mode: result.mode, ...result.invitation };
}

/** Role change or enable/disable; a dealer's Admin is protected. */
async function updateDealerMember(tenantId, userId, { role_id, status }, actor) {
  const tenant = await tenantOr404(tenantId);
  const before = await membershipService.getMembership(userId, tenantId);
  if (!before) throw httpError("That person isn't a member of this dealer", 404);
  const after = await membershipService.updateMember(userId, tenantId, { roleId: role_id, status }, PLATFORM_ACTOR);

  const diff = changedFields(memberView(before), memberView(after), ["role", "status"]);
  if (diff) {
    const user = await userService.getPublicUserById(userId);
    await recordAudit({
      actor,
      action: PLATFORM_AUDIT_ACTION.MEMBER_UPDATE,
      tenant,
      targetUserId: userId,
      target: userTarget(user, user?.email),
      ...diff,
    });
  }
  return after;
}

async function resendDealerInvite(tenantId, invitationId, actor) {
  const tenant = await tenantOr404(tenantId);
  const { activation_link_hours: expiresInHours } = await getSettings();
  const result = await inviteService.resendInvite({ invitationId, tenantId, invitedBy: actor.user._id, expiryHours: expiresInHours });
  if (!result) throw httpError("Invitation not found", 404);
  await deliverResend(result, { tenantId, inviter: null, expiresInHours });
  await recordAudit({
    actor,
    action: PLATFORM_AUDIT_ACTION.MEMBER_INVITE_RESEND,
    tenant,
    target: userTarget(null, result.invitation.email),
  });
  return result.invitation;
}

// ── Roles ──

async function listDealerRoles(tenantId) {
  await tenantOr404(tenantId);
  return roleService.listRoles(tenantId);
}

/** From a template key, or a custom name and permission list. */
async function createDealerRole(tenantId, { template, name, description, permissions }, actor) {
  const tenant = await tenantOr404(tenantId);
  const role = template
    ? await roleService.createRoleFromTemplate(tenantId, template)
    : await roleService.createRole(tenantId, { name, description, permissions });
  await recordAudit({
    actor,
    action: PLATFORM_AUDIT_ACTION.ROLE_CREATE,
    tenant,
    target: roleTarget(role),
    after: { name: role.name, permissions: role.permissions, template: template ?? null },
  });
  return role;
}

async function updateDealerRole(tenantId, roleId, changes, actor) {
  const tenant = await tenantOr404(tenantId);
  const before = await roleService.getRoleById(roleId, tenantId);
  if (!before) throw httpError("Role not found", 404);
  const after = await roleService.updateRole(roleId, tenantId, changes);
  const diff = changedFields(before, after, ROLE_FIELDS);
  if (diff) await recordAudit({ actor, action: PLATFORM_AUDIT_ACTION.ROLE_UPDATE, tenant, target: roleTarget(after), ...diff });
  return after;
}

async function deleteDealerRole(tenantId, roleId, actor) {
  const tenant = await tenantOr404(tenantId);
  const role = await roleService.deleteRole(roleId, tenantId);
  if (!role) throw httpError("Role not found", 404);
  await recordAudit({
    actor,
    action: PLATFORM_AUDIT_ACTION.ROLE_DELETE,
    tenant,
    target: roleTarget(role),
    before: { name: role.name, permissions: role.permissions },
  });
  return role;
}

const listRoleTemplates = () => ROLE_TEMPLATES;

module.exports = {
  listDealerTeam,
  inviteDealerMember,
  updateDealerMember,
  resendDealerInvite,
  listDealerRoles,
  createDealerRole,
  updateDealerRole,
  deleteDealerRole,
  listRoleTemplates,
};
