// controllers/role.controller.js

const roleService = require("../services/role.service");
const { requestPermissions } = require("../services/membership.service");
const { PERMISSION_GROUPS } = require("../config/permissions");
const { success, created, notFound, systemfailure } = require("../utils/http/response");

exports.listRoles = async (req, res) => {
  try {
    const roles = await roleService.listRoles(req.tenantId);
    return success(res, roles);
  } catch (err) {
    return systemfailure(res, err);
  }
};

/** Permission catalogue for the Settings matrix, so the FE needn't copy. */
exports.listPermissions = async (req, res) => {
  try {
    return success(res, PERMISSION_GROUPS);
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.getRole = async (req, res) => {
  try {
    const role = await roleService.getRoleById(req.params.id, req.tenantId);
    if (!role) return notFound(res, "Role not found");
    return success(res, role);
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.createRole = async (req, res) => {
  try {
    const role = await roleService.createRole(req.tenantId, req.body, requestPermissions(req));
    return created(res, role);
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.updateRole = async (req, res) => {
  try {
    const role = await roleService.updateRole(req.params.id, req.tenantId, req.body, requestPermissions(req));
    if (!role) return notFound(res, "Role not found");
    return success(res, role);
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.deleteRole = async (req, res) => {
  try {
    const role = await roleService.deleteRole(req.params.id, req.tenantId);
    if (!role) return notFound(res, "Role not found");
    return success(res, null, "Role deleted");
  } catch (err) {
    return systemfailure(res, err);
  }
};
