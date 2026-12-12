// controllers/platform-user.controller.js

const users = require("../services/platform/platform-user.service");
const { success, systemfailure } = require("../utils/http/response");
const { actorOf, pageOf, paged } = require("../utils/platformRequest");

exports.list = async (req, res) => {
  try {
    const page = pageOf(req.query);
    const { search, role, tenant_id: tenantId } = req.query;
    return success(res, paged(await users.listUsers({ search, role, tenantId, ...page }), page));
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.detail = async (req, res) => {
  try {
    return success(res, await users.getUserDetail(req.params.id));
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.lock = async (req, res) => {
  try {
    const user = await users.setLock(req.params.id, { locked: true, reason: req.body.reason }, actorOf(req));
    return success(res, user, "Account locked and signed out");
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.unlock = async (req, res) => {
  try {
    const user = await users.setLock(req.params.id, { locked: false }, actorOf(req));
    return success(res, user, "Account unlocked");
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.revokeSessions = async (req, res) => {
  try {
    await users.revokeUserSessions(req.params.id, actorOf(req));
    return success(res, null, "Signed out on every device");
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.sendPasswordReset = async (req, res) => {
  try {
    await users.sendPasswordReset(req.params.id, actorOf(req));
    return success(res, null, "Password reset email sent");
  } catch (err) {
    return systemfailure(res, err);
  }
};
