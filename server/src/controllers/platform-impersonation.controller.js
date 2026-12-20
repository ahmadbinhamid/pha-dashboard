// controllers/platform-impersonation.controller.js

const impersonation = require("../services/platform/impersonation.service");
const { success, created, systemfailure } = require("../utils/http/response");
const { actorOf, pageOf, paged } = require("../utils/platformRequest");

exports.start = async (req, res) => {
  try {
    const session = await impersonation.startSession(req.params.id, req.body, actorOf(req));
    return created(res, session, "Impersonation started");
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.list = async (req, res) => {
  try {
    const page = pageOf(req.query);
    const { tenant_id: tenantId, actor_id: actorId, active } = req.query;
    return success(res, paged(await impersonation.listSessions({ tenantId, actorId, activeOnly: active, ...page }), page));
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.end = async (req, res) => {
  try {
    return success(res, await impersonation.endSessionById(req.params.id, actorOf(req)), "Session ended");
  } catch (err) {
    return systemfailure(res, err);
  }
};
