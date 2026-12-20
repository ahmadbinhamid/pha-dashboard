// controllers/report-schedule.controller.js

const scheduleService = require("../services/report-schedule.service");
const { success, created, systemfailure } = require("../utils/http/response");

exports.list = async (req, res) => {
  try {
    return success(res, await scheduleService.listSchedules(req.tenantId));
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.create = async (req, res) => {
  try {
    return created(res, await scheduleService.createSchedule(req.tenantId, req.user._id, req.body), "Report scheduled");
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.update = async (req, res) => {
  try {
    return success(res, await scheduleService.updateSchedule(req.params.id, req.tenantId, req.body), "Schedule updated");
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.remove = async (req, res) => {
  try {
    await scheduleService.deleteSchedule(req.params.id, req.tenantId);
    return success(res, null, "Schedule deleted");
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.sendNow = async (req, res) => {
  try {
    return success(res, await scheduleService.sendNow(req.params.id, req.tenantId), "Report sent");
  } catch (err) {
    return systemfailure(res, err);
  }
};
