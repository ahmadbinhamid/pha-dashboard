// constants/platform.constants.js

// JWT audience for console sessions; tenant routes refuse these tokens.
const PLATFORM_AUDIENCE = "platform";
// Dashboard token a super admin holds while impersonating one dealer.
const IMPERSONATION_AUDIENCE = "impersonation";

const PLATFORM_AUDIT_ACTION = Object.freeze({
  LOGIN: "auth.login",
  LOGIN_FAILED: "auth.login_failed",
  TENANT_CREATE: "tenant.create",
  TENANT_SUSPEND: "tenant.suspend",
  TENANT_REACTIVATE: "tenant.reactivate",
  TENANT_ARCHIVE: "tenant.archive",
  TENANT_RESTORE: "tenant.restore",
  TENANT_PURGE: "tenant.purge",
  USER_LOCK: "user.lock",
  USER_UNLOCK: "user.unlock",
  USER_REVOKE_SESSIONS: "user.revoke_sessions",
  USER_PASSWORD_RESET: "user.password_reset",
  TENANT_UPDATE: "tenant.update",
  TENANT_ACTIVATE: "tenant.activate",
  TENANT_DEACTIVATE: "tenant.deactivate",
  TENANT_MODULES_UPDATE: "tenant.modules_update",
  MODULE_CREATE: "module.create",
  MODULE_UPDATE: "module.update",
  ONBOARDING_INVITE: "onboarding.invite",
  ONBOARDING_RESEND: "onboarding.resend",
  ONBOARDING_REVIEW: "onboarding.review",
  ONBOARDING_APPROVE: "onboarding.approve",
  ONBOARDING_REJECT: "onboarding.reject",
  DEALER_CREATE: "onboarding.dealer_create",
  MEMBER_INVITE: "member.invite",
  MEMBER_UPDATE: "member.update",
  MEMBER_INVITE_RESEND: "member.invite_resend",
  ROLE_CREATE: "role.create",
  ROLE_UPDATE: "role.update",
  ROLE_DELETE: "role.delete",
  IMPERSONATION_START: "impersonation.start",
  IMPERSONATION_END: "impersonation.end",
  IMPERSONATION_ACTION: "impersonation.action",
  SETTINGS_UPDATE: "settings.update",
});

// What an audit entry acted on, shown as its "affected record".
const AUDIT_TARGET = Object.freeze({
  TENANT: "tenant",
  USER: "user",
  ROLE: "role",
  MODULE: "module",
  ONBOARDING: "onboarding",
  SESSION: "impersonation_session",
  SETTINGS: "settings",
  REQUEST: "request",
});

// Why an impersonation session closed.
const IMPERSONATION_END_REASON = Object.freeze({
  EXIT: "exit",
  ENDED_BY_ADMIN: "ended_by_admin",
  REPLACED: "replaced",
});

// Body keys never copied into the audit log from an impersonated request.
const AUDIT_REDACT_KEYS = Object.freeze([
  "password",
  "confirm_password",
  "current_password",
  "new_password",
  "token",
  "secret",
  "secret_key",
  "api_key",
  "api_secret",
  "webhook_secret",
  "smtp_pass",
  "access_token",
  "refresh_token",
]);
// Request bodies are cut to this many characters in an audit entry.
const AUDIT_BODY_MAX_CHARS = 4000;

// Tenant data tabs the console may read; each maps to an existing service.
const PLATFORM_TENANT_DATA = Object.freeze({
  MEMBERS: "members",
  ORDERS: "orders",
  PRODUCTS: "products",
  CUSTOMERS: "customers",
  DOMAINS: "domains",
  CHANNELS: "channels",
});

const PLATFORM_JOB = Object.freeze({
  PURGE_TENANT: "purge_tenant",
  PURGE_SWEEP: "purge_sweep",
  IMAGE_VARIANTS: "image_variants",
  CHAT_INACTIVITY_SWEEP: "chat_inactivity_sweep",
  REPORT_SWEEP: "report_sweep",
});

const PLATFORM_PAGE_SIZE = 25;
const PLATFORM_PAGE_SIZE_MAX = 100;
// Chunk for id-scoped deletes (inventory by product) during a purge.
const PURGE_CHUNK_SIZE = 1000;
// Cache for tenant status lookups made by every sweep and request.
const TENANT_STATUS_CACHE_MS = 60_000;
// Months of sign-ups charted on the overview.
const SIGNUP_TREND_MONTHS = 12;

module.exports = {
  PLATFORM_AUDIENCE,
  IMPERSONATION_AUDIENCE,
  PLATFORM_AUDIT_ACTION,
  AUDIT_TARGET,
  IMPERSONATION_END_REASON,
  AUDIT_REDACT_KEYS,
  AUDIT_BODY_MAX_CHARS,
  PLATFORM_TENANT_DATA,
  PLATFORM_JOB,
  PLATFORM_PAGE_SIZE,
  PLATFORM_PAGE_SIZE_MAX,
  PURGE_CHUNK_SIZE,
  TENANT_STATUS_CACHE_MS,
  SIGNUP_TREND_MONTHS,
};
