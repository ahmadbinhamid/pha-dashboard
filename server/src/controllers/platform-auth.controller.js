// controllers/platform-auth.controller.js

const platformAuth = require("../services/platform/platform-auth.service");
const { success, systemfailure } = require("../utils/http/response");
const { actorOf } = require("../utils/platformRequest");
const { toPublicUser } = require("../utils/user");

exports.login = async (req, res) => {
  try {
    const data = await platformAuth.startLogin(req.body, actorOf(req));
    return success(res, data, "We emailed you a 6-digit code");
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.resendOtp = async (req, res) => {
  try {
    const data = await platformAuth.resendCode(req.body.pending_token);
    return success(res, data, "A new code is on its way");
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.verifyOtp = async (req, res) => {
  try {
    const { user, token } = await platformAuth.verifyLogin(req.body, actorOf(req));
    return success(res, user, "Signed in", token);
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.me = async (req, res) => success(res, toPublicUser(req.user));

exports.logoutEverywhere = async (req, res) => {
  try {
    await platformAuth.signOutEverywhere(req.user);
    return success(res, null, "Signed out on every device");
  } catch (err) {
    return systemfailure(res, err);
  }
};
