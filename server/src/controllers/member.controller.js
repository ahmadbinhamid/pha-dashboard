// controllers/member.controller.js
// Acts on the membership, never the user account, so only this org changes.

const membershipService = require("../services/membership.service");
const { success, notFound, systemfailure } = require("../utils/http/response");

const actorOf = (req) => ({ userId: req.user._id, permissions: membershipService.requestPermissions(req) });

exports.listMembers = async (req, res) => {
  try {
    const members = await membershipService.listMembers(req.tenantId);
    return success(res, members);
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.updateMember = async (req, res) => {
  try {
    const membership = await membershipService.updateMember(
      req.params.userId,
      req.tenantId,
      { roleId: req.body.role_id, status: req.body.status },
      actorOf(req),
    );
    if (!membership) return notFound(res, "That person isn't a member of this organisation");
    return success(res, membership);
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.removeMember = async (req, res) => {
  try {
    const membership = await membershipService.removeMember(req.params.userId, req.tenantId, actorOf(req));
    if (!membership) return notFound(res, "That person isn't a member of this organisation");
    return success(res, null, "Member removed from this organisation");
  } catch (err) {
    return systemfailure(res, err);
  }
};

/** The caller's standing in the current tenant, for owner-only UI. */
exports.getMyAccess = async (req, res) => {
  try {
    return success(res, {
      has_organisation: Boolean(req.tenantId),
      // Sockets carry no tenant header, so they subscribe with this id.
      tenant_id: req.tenantId ? String(req.tenantId) : null,
      is_tenant_admin: membershipService.isRequestTenantAdmin(req),
      role: req.membership?.role_id?.name ?? null,
      permissions: membershipService.requestPermissions(req),
    });
  } catch (err) {
    return systemfailure(res, err);
  }
};

/** The signed-in user's organisations, for the org switcher. */
exports.listMyOrganisations = async (req, res) => {
  try {
    const memberships = await membershipService.listUserMemberships(req.user._id);
    return success(res, memberships);
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.setDefaultOrganisation = async (req, res) => {
  try {
    const membership = await membershipService.setDefaultMembership(req.user._id, req.params.tenantId);
    if (!membership) return notFound(res, "You aren't a member of that organisation");
    return success(res, membership, "Default organisation updated");
  } catch (err) {
    return systemfailure(res, err);
  }
};
