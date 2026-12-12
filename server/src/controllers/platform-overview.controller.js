// controllers/platform-overview.controller.js

const stats = require("../services/platform/platform-stats.service");
const audit = require("../services/platform/platform-audit.service");
const { success, systemfailure } = require("../utils/http/response");
const { pageOf, paged } = require("../utils/platformRequest");

exports.overview = async (req, res) => {
  try {
    return success(res, await stats.getOverview());
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.auditLog = async (req, res) => {
  try {
    const page = pageOf(req.query);
    const { action, tenant_id: tenantId } = req.query;
    return success(res, paged(await audit.listAuditLogs({ action, tenantId, ...page }), page));
  } catch (err) {
    return systemfailure(res, err);
  }
};
