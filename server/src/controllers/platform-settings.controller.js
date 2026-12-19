// controllers/platform-settings.controller.js

const settings = require("../services/platform/platform-settings.service");
const { success, systemfailure } = require("../utils/http/response");
const { actorOf } = require("../utils/platformRequest");

exports.get = async (req, res) => {
  try {
    return success(res, await settings.getSettings());
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.update = async (req, res) => {
  try {
    return success(res, await settings.updateSettings(req.body, actorOf(req)), "Settings saved");
  } catch (err) {
    return systemfailure(res, err);
  }
};
