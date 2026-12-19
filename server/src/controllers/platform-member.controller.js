// controllers/platform-member.controller.js
// A dealer's users and roles, plus the role/permission catalogues.

const members = require("../services/platform/platform-member.service");
const { PERMISSION_GROUPS } = require("../config/permissions");
const { success, created, systemfailure } = require("../utils/http/response");
const { actorOf } = require("../utils/platformRequest");

exports.team = async (req, res) => {
  try {
    return success(res, await members.listDealerTeam(req.params.id));
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.invite = async (req, res) => {
  try {
    return created(res, await members.inviteDealerMember(req.params.id, req.body, actorOf(req)), "Invite sent");
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.update = async (req, res) => {
  try {
    const membership = await members.updateDealerMember(req.params.id, req.params.userId, req.body, actorOf(req));
    return success(res, membership, "Access updated");
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.resendInvite = async (req, res) => {
  try {
    const invitation = await members.resendDealerInvite(req.params.id, req.params.invitationId, actorOf(req));
    return success(res, invitation, "Invite resent; the previous link no longer works");
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.roles = async (req, res) => {
  try {
    return success(res, await members.listDealerRoles(req.params.id));
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.createRole = async (req, res) => {
  try {
    return created(res, await members.createDealerRole(req.params.id, req.body, actorOf(req)), "Role created");
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.updateRole = async (req, res) => {
  try {
    return success(res, await members.updateDealerRole(req.params.id, req.params.roleId, req.body, actorOf(req)), "Role saved");
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.deleteRole = async (req, res) => {
  try {
    await members.deleteDealerRole(req.params.id, req.params.roleId, actorOf(req));
    return success(res, null, "Role deleted");
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.roleTemplates = async (req, res) => {
  try {
    return success(res, members.listRoleTemplates());
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.permissions = async (req, res) => {
  try {
    return success(res, PERMISSION_GROUPS);
  } catch (err) {
    return systemfailure(res, err);
  }
};
