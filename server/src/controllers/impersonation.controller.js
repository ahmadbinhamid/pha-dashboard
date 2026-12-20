// controllers/impersonation.controller.js
// Dashboard side of impersonation: the banner's session and its Exit.

const impersonation = require("../services/platform/impersonation.service");
const { actorOf } = require("../utils/platformRequest");
const { success, forbidden, systemfailure } = require("../utils/http/response");

const NOT_IMPERSONATING = "This session isn't an impersonation";

exports.current = async (req, res) => {
  try {
    if (!req.impersonation) return forbidden(res, NOT_IMPERSONATING);
    return success(res, impersonation.bannerView(req.impersonation));
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.exit = async (req, res) => {
  try {
    if (!req.impersonation) return forbidden(res, NOT_IMPERSONATING);
    await impersonation.exitSession(req.impersonation, actorOf(req));
    return success(res, null, "Impersonation ended");
  } catch (err) {
    return systemfailure(res, err);
  }
};
