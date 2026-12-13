// routes/checkout-recovery.routes.js
// Storefront: save a checkout for the cart email, and reopen it later.

const router = require("express").Router();
const asyncHandler = require("../middlewares/asyncHandler");
const { resolveGuestTenant } = require("../middlewares/tenant");
const { checkoutCaptureLimiter, emailLinkLimiter } = require("../middlewares/rateLimit");
const validate = require("../middlewares/validate");
const v = require("../validators/automation.validation");
const ctrl = require("../controllers/automation.controller");

router.post("/", checkoutCaptureLimiter, resolveGuestTenant(), validate(v.captureCheckout), asyncHandler(ctrl.captureCheckout));
router.get("/:token", emailLinkLimiter, resolveGuestTenant(), validate(v.recoveryToken), asyncHandler(ctrl.getRecoveryCart));

module.exports = router;
