// controllers/automation.controller.js

const automationService = require("../services/campaign/automation.service");
const checkoutRecovery = require("../services/campaign/checkout-recovery.service");
const { handle } = require("../utils/http/handle");

exports.listAutomations = handle((req) => automationService.listAutomations(req.tenantId));
exports.getAutomation = handle((req) => automationService.getAutomation(req.tenantId, req.params.kind));
exports.updateAutomation = handle((req) => automationService.updateAutomation(req.tenantId, req.params.kind, req.body), {
  message: "Automation saved",
});
exports.setEnabled = handle((req) => automationService.setAutomationEnabled(req.tenantId, req.params.kind, req.body.enabled), {
  message: "Automation updated",
});
exports.previewAutomation = handle((req) => automationService.previewAutomation(req.tenantId, req.params.kind, req.body));

exports.captureCheckout = handle((req) => checkoutRecovery.captureCheckout(req.tenantId, req.body));
exports.getRecoveryCart = handle((req) => checkoutRecovery.getRecoveryCart(req.tenantId, req.params.token));
