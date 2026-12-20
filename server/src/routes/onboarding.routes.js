// routes/onboarding.routes.js
// Public onboarding form, opened from the emailed link; no account needed.

const router = require("express").Router();
const asyncHandler = require("../middlewares/asyncHandler");
const validate = require("../middlewares/validate");
const { emailLinkLimiter } = require("../middlewares/rateLimit");
const V = require("../validators/onboarding.validation");
const ctrl = require("../controllers/onboarding.controller");

// Business details and contact data: never cached by a browser or proxy.
router.use(emailLinkLimiter, (req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

router.get("/token/:token", validate(V.tokenParam), asyncHandler(ctrl.getForm));
router.put("/token/:token", validate(V.saveDraft), asyncHandler(ctrl.saveDraft));
router.post("/token/:token/submit", validate(V.submit), asyncHandler(ctrl.submit));

module.exports = router;
