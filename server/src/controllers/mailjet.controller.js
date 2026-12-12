// controllers/mailjet.controller.js

const connectionService = require("../services/mailjet/mailjet-connection.service");
const { processWebhook } = require("../services/mailjet/mailjet-webhook.service");
const { success, systemfailure } = require("../utils/http/response");
const { logger } = require("../loaders/logging");

exports.getStatus = async (req, res) => {
  try {
    return success(res, await connectionService.getStatus(req.tenantId));
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.connect = async (req, res) => {
  try {
    return success(res, await connectionService.connect(req.tenantId, req.body), "Mailjet connected");
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.disconnect = async (req, res) => {
  try {
    return success(res, await connectionService.disconnect(req.tenantId), "Mailjet disconnected");
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.setSender = async (req, res) => {
  try {
    return success(res, await connectionService.setSender(req.tenantId, req.body), "Sender saved");
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.refreshSender = async (req, res) => {
  try {
    return success(res, await connectionService.refreshSender(req.tenantId));
  } catch (err) {
    return systemfailure(res, err);
  }
};

// Always 200: any other code makes Mailjet retry every 30s for a day.
exports.webhook = async (req, res) => {
  try {
    const known = await processWebhook(req.params.token, req.body);
    if (!known) logger.warn("[mailjet-webhook] unknown token");
  } catch (err) {
    logger.error("[mailjet-webhook] failed", { error: err.message });
  }
  return res.status(200).end();
};
