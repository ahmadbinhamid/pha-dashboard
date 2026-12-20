// routes/automation.routes.js
// Abandoned cart, welcome and win-back emails, under /campaigns.

const router = require("express").Router();
const asyncHandler = require("../middlewares/asyncHandler");
const { auth, requirePermission } = require("../middlewares/auth");
const validate = require("../middlewares/validate");
const v = require("../validators/automation.validation");
const ctrl = require("../controllers/automation.controller");

const canView = requirePermission("automations.view");

router.get("/automations", auth(), canView, asyncHandler(ctrl.listAutomations));
router.get("/automations/:kind", auth(), canView, validate(v.kindParam), asyncHandler(ctrl.getAutomation));
router.patch("/automations/:kind", auth(), requirePermission("automations.update"), validate(v.updateAutomation), asyncHandler(ctrl.updateAutomation));
router.post("/automations/:kind/enabled", auth(), requirePermission("automations.send"), validate(v.setEnabled), asyncHandler(ctrl.setEnabled));
router.post("/automations/:kind/preview", auth(), canView, validate(v.previewAutomation), asyncHandler(ctrl.previewAutomation));

module.exports = router;
