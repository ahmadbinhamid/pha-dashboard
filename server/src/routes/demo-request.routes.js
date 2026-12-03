// routes/demo-request.routes.js

const router = require("express").Router();
const asyncHandler = require("../middlewares/asyncHandler");
const validate = require("../middlewares/validate");
const { publicFormLimiter } = require("../middlewares/rateLimit");
const v = require("../validators/demo-request.validation");
const ctrl = require("../controllers/demo-request.controller");

// No tenant: goes to the platform inbox; rate-limited as each send is an email.
router.post("/", publicFormLimiter, validate(v.submit), asyncHandler(ctrl.submit));

module.exports = router;
