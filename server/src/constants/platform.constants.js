// constants/platform.constants.js

// JWT audience for console sessions; tenant routes refuse these tokens.
const PLATFORM_AUDIENCE = "platform";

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
});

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
  PLATFORM_AUDIT_ACTION,
  PLATFORM_TENANT_DATA,
  PLATFORM_JOB,
  PLATFORM_PAGE_SIZE,
  PLATFORM_PAGE_SIZE_MAX,
  PURGE_CHUNK_SIZE,
  TENANT_STATUS_CACHE_MS,
  SIGNUP_TREND_MONTHS,
};
