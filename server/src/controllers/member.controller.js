// controllers/member.controller.js
// Acts on the membership, never the user account, so only this org changes.

const membershipService = require("../services/membership.service");
const { bannerView } = require("../services/platform/impersonation.service");
const { toUploadUrl } = require("../utils/uploadUrl");
const { success, notFound, forbidden, systemfailure } = require("../utils/http/response");

const actorOf = (req) => ({ userId: req.user._id, permissions: membershipService.heldPermissions(req) });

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
      modules: req.moduleScope?.modules ?? [],
      integrations: req.moduleScope?.integrations ?? [],
      impersonation: req.impersonation ? bannerView(req.impersonation) : null,
    });
  } catch (err) {
    return systemfailure(res, err);
  }
};

// An impersonating admin sees only the dealer they entered.
function impersonatedOrganisation({ tenant, membership }) {
  const { _id, name, company_name, slug, logo_url, status } = tenant;
  return { ...membership, is_default: true, tenant_id: { _id, name, company_name, slug, status, logo_url: toUploadUrl(logo_url) } };
}

/** The signed-in user's organisations, for the org switcher. */
exports.listMyOrganisations = async (req, res) => {
  try {
    if (req.impersonation) return success(res, [impersonatedOrganisation(req)]);
    const memberships = await membershipService.listUserMemberships(req.user._id);
    return success(res, memberships);
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.setDefaultOrganisation = async (req, res) => {
  try {
    if (req.impersonation) return forbidden(res, "Not available while impersonating");
    const membership = await membershipService.setDefaultMembership(req.user._id, req.params.tenantId);
    if (!membership) return notFound(res, "You aren't a member of that organisation");
    return success(res, membership, "Default organisation updated");
  } catch (err) {
    return systemfailure(res, err);
  }
};
