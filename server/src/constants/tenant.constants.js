// constants/tenant.constants.js

const TENANT_STATUS = Object.freeze({
  ACTIVE: "active",
  SUSPENDED: "suspended",
  // Closed by the platform but kept; reactivated with "activate".
  INACTIVE: "inactive",
  // Pending permanent deletion; restorable until delete_after passes.
  ARCHIVED: "archived",
});

// jsonerr.code on a 403, so the dashboard can show a suspended screen.
const TENANT_ERROR_CODE = Object.freeze({ UNAVAILABLE: "TENANT_UNAVAILABLE" });

// BYOK integrations; eBay keeps its own enum for its extra OAuth states.
const CONNECTION_STATUS = Object.freeze({
  NOT_CONNECTED: "not_connected",
  CONNECTED: "connected",
  ERROR: "error",
});

// Host for payment/order links: shared page or "<slug>.<domain>"; same app.
const PAYMENT_DOMAIN_MODE = Object.freeze({
  DEFAULT: "default",
  VENDOR_SLUG: "vendor_slug",
});

// Free-text dealer profile limits, shared by onboarding and the console.
const TENANT_PROFILE_LIMITS = Object.freeze({
  NAME_MAX: 100,
  CONTACT_MAX: 100,
  PHONE_MAX: 30,
  ADDRESS_MAX: 300,
  NOTES_MAX: 2000,
  EMPLOYEES_MAX: 100_000,
});

// NOTE: Google's brand cap (70) is under Meta's (100), so it caps both.
const TENANT_DEFAULT_BRAND_MAX = 70;

module.exports = {
  TENANT_DEFAULT_BRAND_MAX,
  TENANT_PROFILE_LIMITS,
  TENANT_STATUS,
  TENANT_ERROR_CODE,
  CONNECTION_STATUS,
  PAYMENT_DOMAIN_MODE,
};
