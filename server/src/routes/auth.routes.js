// routes/auth.routes.js

const router = require("express").Router();

const asyncHandler = require("../middlewares/asyncHandler");
const validate = require("../middlewares/validate");
const { textForm } = require("../middlewares/upload");
const { auth, superadmin, notImpersonating } = require("../middlewares/auth");
const {
  loginAccountLimiter,
  loginNetworkLimiter,
  otpVerifyLimiter,
  otpResendLimiter,
  forgotPasswordLimiter,
  passwordResetLimiter,
  signupLimiter,
  confirmSelfLimiter,
} = require("../middlewares/rateLimit");
const V = require("../validators/auth.validation");
const ctrl = require("../controllers/auth.controller");

// Self-service signup: a new tenant and its first admin.
router.post(
  "/register-tenant",
  signupLimiter,
  textForm,
  validate(V.registerTenant),
  asyncHandler(ctrl.registerTenant)
);

// login
router.post(
  "/login",
  textForm,
  // NOTE: after textForm so a multipart body's email is parsed in time.
  loginNetworkLimiter,
  loginAccountLimiter,
  validate(V.login),
  asyncHandler(ctrl.login)
);

// Completes login when one email belongs to staff in several tenants.
router.post(
  "/select-organization",
  loginNetworkLimiter,
  textForm,
  validate(V.selectOrganization),
  asyncHandler(ctrl.selectOrganization)
);

// verify OTP for login
router.post(
  "/verify-otp",
  textForm,
  otpVerifyLimiter,
  validate(V.verifyOTP),
  asyncHandler(ctrl.verifyOTP)
);

// resend OTP for login
router.post(
  "/resend-otp",
  textForm,
  otpResendLimiter,
  validate(V.resendOTP),
  asyncHandler(ctrl.resendOTP)
);

// forgot password
router.post(
  "/forgot-password",
  textForm,
  forgotPasswordLimiter,
  validate(V.forgotPassword),
  asyncHandler(ctrl.forgotPassword)
);

// reset password
router.post(
  "/reset-password",
  passwordResetLimiter,
  textForm,
  validate(V.resetPassword),
  asyncHandler(ctrl.resetPassword)
);

// auth middleware(for protected routes)
router.use(auth(), notImpersonating);

// verify account (initial verification) - Superadmin only
router.post(
  "/verify-account",
  textForm,
  superadmin,
  validate(V.verifyAccount),
  asyncHandler(ctrl.verifyAccount)
);

// Change password (self) — authenticated user
router.post(
  "/change-password",
  confirmSelfLimiter,
  textForm,
  validate(V.changePassword),
  asyncHandler(ctrl.changePassword)
);

module.exports = router;
