// routes/platform.routes.js
// Super admin console API: console token, IP allowlist, audited writes.

const router = require("express").Router();
const asyncHandler = require("../middlewares/asyncHandler");
const validate = require("../middlewares/validate");
const { platformAuth, platformIpAllowlist, confirmPassword } = require("../middlewares/platformAuth");
const {
  platformApiLimiter,
  platformLoginLimiter,
  platformOtpLimiter,
  platformConfirmLimiter,
} = require("../middlewares/rateLimit");
const V = require("../validators/platform.validation");
const authCtrl = require("../controllers/platform-auth.controller");
const tenantCtrl = require("../controllers/platform-tenant.controller");
const userCtrl = require("../controllers/platform-user.controller");
const overviewCtrl = require("../controllers/platform-overview.controller");

// Tenant data and PII: never cached by a browser or proxy.
const noStore = (req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
};

router.use(noStore, platformIpAllowlist, platformApiLimiter);

router.post("/auth/login", platformLoginLimiter, validate(V.login), asyncHandler(authCtrl.login));
router.post("/auth/verify-otp", platformOtpLimiter, validate(V.verifyOtp), asyncHandler(authCtrl.verifyOtp));
router.post("/auth/resend-otp", platformOtpLimiter, validate(V.resendOtp), asyncHandler(authCtrl.resendOtp));

router.use(platformAuth);

// Destructive steps re-check the password, with their own failure limit.
const confirmed = [platformConfirmLimiter, asyncHandler(confirmPassword)];

router.get("/auth/me", asyncHandler(authCtrl.me));
router.post("/auth/logout-all", asyncHandler(authCtrl.logoutEverywhere));

router.get("/overview", asyncHandler(overviewCtrl.overview));
router.get("/audit", validate(V.listAudit), asyncHandler(overviewCtrl.auditLog));

router.get("/tenants", validate(V.listTenants), asyncHandler(tenantCtrl.list));
router.post("/tenants", validate(V.createTenant), ...confirmed, asyncHandler(tenantCtrl.create));
router.get("/tenants/:id", validate(V.idParam), asyncHandler(tenantCtrl.detail));
router.get("/tenants/:id/data/:kind", validate(V.tenantData), asyncHandler(tenantCtrl.data));
router.post("/tenants/:id/suspend", validate(V.changeStatusWithReason), ...confirmed, asyncHandler(tenantCtrl.changeStatus("suspend")));
router.post("/tenants/:id/reactivate", validate(V.changeStatus), ...confirmed, asyncHandler(tenantCtrl.changeStatus("reactivate")));
router.post("/tenants/:id/archive", validate(V.changeStatusWithReason), ...confirmed, asyncHandler(tenantCtrl.changeStatus("archive")));
router.post("/tenants/:id/restore", validate(V.changeStatus), ...confirmed, asyncHandler(tenantCtrl.changeStatus("restore")));
router.post("/tenants/:id/purge", validate(V.purgeTenant), ...confirmed, asyncHandler(tenantCtrl.purge));

router.get("/users", validate(V.listUsers), asyncHandler(userCtrl.list));
router.get("/users/:id", validate(V.idParam), asyncHandler(userCtrl.detail));
router.post("/users/:id/lock", validate(V.lockUser), ...confirmed, asyncHandler(userCtrl.lock));
router.post("/users/:id/unlock", validate(V.confirmOnly), ...confirmed, asyncHandler(userCtrl.unlock));
router.post("/users/:id/revoke-sessions", validate(V.confirmOnly), ...confirmed, asyncHandler(userCtrl.revokeSessions));
router.post("/users/:id/password-reset", validate(V.confirmOnly), ...confirmed, asyncHandler(userCtrl.sendPasswordReset));

module.exports = router;
