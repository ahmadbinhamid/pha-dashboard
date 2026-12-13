// controllers/push.controller.js

const pushService = require("../services/push.service");
const { success, systemfailure } = require("../utils/http/response");

exports.getConfig = async (req, res) => {
  try {
    return success(res, pushService.getPushConfig());
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.registerDevice = async (req, res) => {
  try {
    await pushService.registerDevice(req.user._id, req.body);
    return success(res, null);
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.removeDevice = async (req, res) => {
  try {
    await pushService.removeDevice(req.user._id, req.body.endpoint);
    return success(res, null);
  } catch (err) {
    return systemfailure(res, err);
  }
};
