// constants/platform-settings.constants.js

// The one settings document's key.
const PLATFORM_SETTINGS_KEY = "global";

// Bounds the console may set; defaults come from config.
const PLATFORM_SETTINGS_LIMITS = Object.freeze({
  ONBOARDING_LINK_DAYS: { MIN: 1, MAX: 90 },
  ACTIVATION_LINK_HOURS: { MIN: 1, MAX: 720 },
  IMPERSONATION_MINUTES: { MIN: 5, MAX: 240 },
  NOTIFY_EMAILS_MAX: 10,
});

// Settings are read on invite, impersonation and submit; rarely changed.
const PLATFORM_SETTINGS_CACHE_MS = 60_000;

module.exports = { PLATFORM_SETTINGS_KEY, PLATFORM_SETTINGS_LIMITS, PLATFORM_SETTINGS_CACHE_MS };
