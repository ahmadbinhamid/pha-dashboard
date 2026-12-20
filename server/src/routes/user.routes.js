// routes/user.routes.js

const router = require("express").Router();

const asyncHandler = require("../middlewares/asyncHandler");
const { confirmSelfLimiter } = require("../middlewares/rateLimit");
const validate = require("../middlewares/validate");
const { textForm } = require("../middlewares/upload");
const { auth, notImpersonating } = require("../middlewares/auth");
const V = require("../validators/user.validation");
const ctrl = require("../controllers/user.controller");

// All routes below require authentication
router.use(auth());

// update current user's profile
router.put("/", notImpersonating, textForm, validate(V.updateUser), asyncHandler(ctrl.updateUser));

// toggle current user's two-factor authentication
router.patch("/two-factor", notImpersonating, confirmSelfLimiter, textForm, validate(V.setTwoFactor), asyncHandler(ctrl.setTwoFactor));

// get current user's profile
router.get("/profile", asyncHandler(ctrl.getProfile));

module.exports = router;
