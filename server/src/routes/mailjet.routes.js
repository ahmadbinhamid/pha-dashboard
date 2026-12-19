// routes/mailjet.routes.js
// A tenant's own Mailjet account, plus Mailjet's public event webhook.

const router = require("express").Router();
const asyncHandler = require("../middlewares/asyncHandler");
const { auth, requirePermission, requireIntegration } = require("../middlewares/auth");
const { INTEGRATION_KEY } = require("../constants/module.constants");
const validate = require("../middlewares/validate");
const v = require("../validators/mailjet.validation");
const { mailjetWebhook } = require("../validators/campaign.validation");
const ctrl = require("../controllers/mailjet.controller");

// Public: Mailjet can't sign requests; the unguessable token picks the tenant.
router.post("/webhook/:token", validate(mailjetWebhook), asyncHandler(ctrl.webhook));

const canView = requirePermission("integrations.view", "campaigns.view");
const canConfigure = requirePermission("integrations.update");

router.get("/", auth(), canView, asyncHandler(ctrl.getStatus));
router.put("/", auth(), canConfigure, requireIntegration(INTEGRATION_KEY.MAILJET), validate(v.connect), asyncHandler(ctrl.connect));
router.delete("/", auth(), canConfigure, asyncHandler(ctrl.disconnect));
router.put("/sender", auth(), canConfigure, validate(v.setSender), asyncHandler(ctrl.setSender));
router.post("/sender/refresh", auth(), requirePermission("integrations.update", "campaigns.send"), asyncHandler(ctrl.refreshSender));

module.exports = router;
