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
const onboardingCtrl = require("../controllers/platform-onboarding.controller");
const moduleCtrl = require("../controllers/platform-module.controller");
const memberCtrl = require("../controllers/platform-member.controller");
const impersonationCtrl = require("../controllers/platform-impersonation.controller");
const settingsCtrl = require("../controllers/platform-settings.controller");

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

// High-impact steps re-check the password, with their own failure limit.
const confirmed = [platformConfirmLimiter, asyncHandler(confirmPassword)];

router.get("/auth/me", asyncHandler(authCtrl.me));
router.post("/auth/logout-all", asyncHandler(authCtrl.logoutEverywhere));

router.get("/overview", asyncHandler(overviewCtrl.overview));
router.get("/audit", validate(V.listAudit), asyncHandler(overviewCtrl.auditLog));
router.get("/audit/actors", asyncHandler(overviewCtrl.auditActors));

router.get("/onboarding", validate(V.listOnboarding), asyncHandler(onboardingCtrl.list));
router.get("/onboarding/counts", asyncHandler(onboardingCtrl.counts));
router.post("/onboarding", validate(V.inviteOnboarding), asyncHandler(onboardingCtrl.invite));
router.get("/onboarding/:id", validate(V.idParam), asyncHandler(onboardingCtrl.detail));
router.post("/onboarding/:id/resend", validate(V.idParam), asyncHandler(onboardingCtrl.resend));
router.post("/onboarding/:id/review", validate(V.idParam), asyncHandler(onboardingCtrl.review));
router.post("/onboarding/:id/approve", validate(V.approveOnboarding), asyncHandler(onboardingCtrl.approve));
router.post("/onboarding/:id/reject", validate(V.rejectOnboarding), asyncHandler(onboardingCtrl.reject));
router.post("/onboarding/:id/create-dealer", validate(V.createDealer), ...confirmed, asyncHandler(onboardingCtrl.createDealer));

router.get("/modules", validate(V.kindQuery), asyncHandler(moduleCtrl.list));
router.post("/modules", validate(V.createModule), ...confirmed, asyncHandler(moduleCtrl.create));
router.patch("/modules/:key", validate(V.updateModule), ...confirmed, asyncHandler(moduleCtrl.update));
router.get("/modules/:key/tenants", validate(V.moduleTenants), asyncHandler(moduleCtrl.tenants));

router.get("/roles/templates", asyncHandler(memberCtrl.roleTemplates));
router.get("/permissions", asyncHandler(memberCtrl.permissions));

router.get("/impersonations", validate(V.listImpersonations), asyncHandler(impersonationCtrl.list));
router.post("/impersonations/:id/end", validate(V.idParam), asyncHandler(impersonationCtrl.end));

router.get("/settings", asyncHandler(settingsCtrl.get));
router.put("/settings", validate(V.updateSettings), ...confirmed, asyncHandler(settingsCtrl.update));

router.get("/tenants", validate(V.listTenants), asyncHandler(tenantCtrl.list));
router.post("/tenants", validate(V.createTenant), ...confirmed, asyncHandler(tenantCtrl.create));
router.get("/tenants/:id", validate(V.idParam), asyncHandler(tenantCtrl.detail));
router.patch("/tenants/:id", validate(V.updateTenant), asyncHandler(tenantCtrl.update));
router.put("/tenants/:id/modules", validate(V.updateTenantModules), ...confirmed, asyncHandler(tenantCtrl.updateModules));
router.get("/tenants/:id/data/:kind", validate(V.tenantData), asyncHandler(tenantCtrl.data));
router.post("/tenants/:id/impersonate", validate(V.impersonate), ...confirmed, asyncHandler(impersonationCtrl.start));
router.get("/tenants/:id/team", validate(V.idParam), asyncHandler(memberCtrl.team));
router.post("/tenants/:id/members", validate(V.inviteMember), asyncHandler(memberCtrl.invite));
router.patch("/tenants/:id/members/:userId", validate(V.updateMember), asyncHandler(memberCtrl.update));
router.post("/tenants/:id/invitations/:invitationId/resend", validate(V.tenantInviteParam), asyncHandler(memberCtrl.resendInvite));
router.get("/tenants/:id/roles", validate(V.idParam), asyncHandler(memberCtrl.roles));
router.post("/tenants/:id/roles", validate(V.createRole), asyncHandler(memberCtrl.createRole));
router.put("/tenants/:id/roles/:roleId", validate(V.updateRole), asyncHandler(memberCtrl.updateRole));
router.delete("/tenants/:id/roles/:roleId", validate(V.tenantRoleParam), asyncHandler(memberCtrl.deleteRole));
router.post("/tenants/:id/suspend", validate(V.changeStatusWithReason), ...confirmed, asyncHandler(tenantCtrl.changeStatus("suspend")));
router.post("/tenants/:id/reactivate", validate(V.changeStatus), ...confirmed, asyncHandler(tenantCtrl.changeStatus("reactivate")));
router.post("/tenants/:id/archive", validate(V.changeStatusWithReason), ...confirmed, asyncHandler(tenantCtrl.changeStatus("archive")));
router.post("/tenants/:id/restore", validate(V.changeStatus), ...confirmed, asyncHandler(tenantCtrl.changeStatus("restore")));
router.post("/tenants/:id/deactivate", validate(V.changeStatusWithReason), ...confirmed, asyncHandler(tenantCtrl.changeStatus("deactivate")));
router.post("/tenants/:id/activate", validate(V.changeStatus), ...confirmed, asyncHandler(tenantCtrl.changeStatus("activate")));
router.post("/tenants/:id/purge", validate(V.purgeTenant), ...confirmed, asyncHandler(tenantCtrl.purge));

router.get("/users", validate(V.listUsers), asyncHandler(userCtrl.list));
router.get("/users/:id", validate(V.idParam), asyncHandler(userCtrl.detail));
router.post("/users/:id/lock", validate(V.lockUser), ...confirmed, asyncHandler(userCtrl.lock));
router.post("/users/:id/unlock", validate(V.confirmOnly), ...confirmed, asyncHandler(userCtrl.unlock));
router.post("/users/:id/revoke-sessions", validate(V.confirmOnly), ...confirmed, asyncHandler(userCtrl.revokeSessions));
router.post("/users/:id/password-reset", validate(V.confirmOnly), ...confirmed, asyncHandler(userCtrl.sendPasswordReset));

module.exports = router;
