// controllers/platform-tenant.controller.js

const tenants = require("../services/platform/platform-tenant.service");
const { success, created, requestConflict, systemfailure } = require("../utils/http/response");
const { actorOf, pageOf, paged } = require("../utils/platformRequest");

exports.list = async (req, res) => {
  try {
    const page = pageOf(req.query);
    const { search, status, module, integration, sort } = req.query;
    const result = await tenants.listTenants({ search, status, module, integration, sort, ...page });
    return success(res, paged(result, page));
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.detail = async (req, res) => {
  try {
    return success(res, await tenants.getTenantDetail(req.params.id));
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.update = async (req, res) => {
  try {
    return success(res, await tenants.updateTenantProfile(req.params.id, req.body, actorOf(req)), "Dealer updated");
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.updateModules = async (req, res) => {
  try {
    return success(res, await tenants.updateTenantModules(req.params.id, req.body, actorOf(req)), "Access updated");
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.create = async (req, res) => {
  try {
    const tenant = await tenants.createTenant(req.body, actorOf(req));
    return created(res, tenant, "Tenant created");
  } catch (err) {
    if (err.code === 11000) return requestConflict(res, "A tenant with that name or code already exists");
    return systemfailure(res, err);
  }
};

const MESSAGES = {
  suspend: "Tenant suspended",
  reactivate: "Tenant reactivated",
  deactivate: "Tenant deactivated",
  activate: "Tenant activated",
  archive: "Tenant archived",
  restore: "Tenant restored",
};

/** One handler per lifecycle step, e.g. changeStatus("suspend"). */
exports.changeStatus = (transition) => async (req, res) => {
  try {
    const tenant = await tenants.changeTenantStatus(req.params.id, transition, req.body, actorOf(req));
    return success(res, tenant, MESSAGES[transition]);
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.purge = async (req, res) => {
  try {
    await tenants.requestPurge(req.params.id, req.body, actorOf(req));
    return success(res, null, "Deletion started. It finishes in the background.");
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.data = async (req, res) => {
  try {
    const page = pageOf(req.query);
    const result = await tenants.getTenantData(req.params.id, req.params.kind, { ...page, search: req.query.search });
    return success(res, paged(result, page));
  } catch (err) {
    return systemfailure(res, err);
  }
};
