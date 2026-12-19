// routes/meta.routes.js
// Meta connect flow only; listings use the generic /listings API.

const router = require("express").Router();
const asyncHandler = require("../middlewares/asyncHandler");
const { auth, requirePermission, requireIntegration } = require("../middlewares/auth");
const { INTEGRATION_KEY } = require("../constants/module.constants");
const validate = require("../middlewares/validate");
const connectV = require("../validators/oauth-connect.validation");
const oauthV = require("../validators/meta.oauth.validation");
const ctrl = require("../controllers/meta.controller");

router.get("/oauth/connect-url", auth(), requirePermission("integrations.update"), requireIntegration(INTEGRATION_KEY.META), asyncHandler(ctrl.getConnectUrl));
// Public: Meta redirects the browser here directly, no JWT available.
router.get("/oauth/callback", asyncHandler(ctrl.oauthCallback));
router.post("/oauth/finish", auth(), requirePermission("integrations.update"), requireIntegration(INTEGRATION_KEY.META), validate(connectV.finishConnect), asyncHandler(ctrl.finishOAuth));
router.get("/oauth/catalogs", auth(), requirePermission("integrations.update"), asyncHandler(ctrl.getCatalogs));
router.post("/oauth/disconnect", auth(), requirePermission("integrations.update"), asyncHandler(ctrl.disconnect));
router.post("/oauth/complete", auth(), requirePermission("integrations.update"), requireIntegration(INTEGRATION_KEY.META), validate(oauthV.completeConnect), asyncHandler(ctrl.completeConnect));

module.exports = router;
