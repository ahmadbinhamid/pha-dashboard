// controllers/platform-module.controller.js

const modules = require("../services/platform/platform-module.service");
const { success, created, systemfailure } = require("../utils/http/response");
const { actorOf, pageOf, paged } = require("../utils/platformRequest");

exports.list = async (req, res) => {
  try {
    return success(res, await modules.listModules(req.query.kind));
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.create = async (req, res) => {
  try {
    return created(res, await modules.createModule(req.body, actorOf(req)), "Added to the registry");
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.update = async (req, res) => {
  try {
    return success(res, await modules.updateModule(req.params.key, req.body, actorOf(req)), "Saved");
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.tenants = async (req, res) => {
  try {
    const page = pageOf(req.query);
    return success(res, paged(await modules.listModuleTenants(req.params.key, page), page));
  } catch (err) {
    return systemfailure(res, err);
  }
};
