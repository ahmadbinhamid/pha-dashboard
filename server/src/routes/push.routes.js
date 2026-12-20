// routes/push.routes.js

const router = require("express").Router();
const asyncHandler = require("../middlewares/asyncHandler");
const { auth, tenantMember, notImpersonating } = require("../middlewares/auth");
const validate = require("../middlewares/validate");
const v = require("../validators/push.validation");
const ctrl = require("../controllers/push.controller");

// The signed-in user's own devices, so no extra permission is needed.
router.get("/config", auth(), tenantMember, asyncHandler(ctrl.getConfig));
router.put("/device", auth(), tenantMember, notImpersonating, validate(v.registerDevice), asyncHandler(ctrl.registerDevice));
router.delete("/device", auth(), tenantMember, validate(v.removeDevice), asyncHandler(ctrl.removeDevice));

module.exports = router;
