const router = require("express").Router();

const asyncHandler = require("../middlewares/asyncHandler");
const { inquiryLimiter } = require("../middlewares/rateLimit");
const { resolveGuestTenant } = require("../middlewares/tenant");
const validate = require("../middlewares/validate");
const { textForm } = require("../middlewares/upload");
const V = require("../validators/inquiry.validation");
const ctrl = require("../controllers/inquiry.controller");

// Tenant from X-Tenant-Slug so the notice lands in that tenant's own inbox.
router.post("/", inquiryLimiter, resolveGuestTenant(), textForm, validate(V.submit), asyncHandler(ctrl.submit));

module.exports = router;
