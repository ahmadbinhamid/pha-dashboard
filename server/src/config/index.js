// config/index.js

require("dotenv").config();

const dns = require("dns");
const path = require("path");
const { assertSecureConfig } = require("./assertSecureConfig");

// Some hosts publish unroutable AAAA records; undici falls back to IPv4 slowly.
dns.setDefaultResultOrder("ipv4first");

const get = (key, def) => process.env[key] ?? def;
const getNum = (key, def) => {
  const v = process.env[key];
  if (v === undefined || v === "") return def;
  const n = Number(v);
  return Number.isFinite(n) ? n : def;
};

const config = {
  env: get("NODE_ENV", "development"),
  appEnv: get("APP_ENV", "development"),
  port: getNum("PORT", 7000),
  mongoUri: get("MONGO_URI", "mongodb://localhost:27017/partshub-australia"),
  logLevel: get("LOG_LEVEL", "info"),

  jwt: {
    secret: get("JWT_SECRET", "change_me"),
    expiresIn: get("JWT_EXPIRES_IN", "2h"),
  },

  security: {
    // 32-byte hex key; encrypts stored third-party credentials at rest.
    encryptionKey: get("ENCRYPTION_KEY", null),
  },

  otp: {
    expiryMinutes: getNum("OTP_EXPIRY_MINUTES", 2),
  },

  passwordReset: {
    expiryMinutes: getNum("PASSWORD_RESET_EXPIRY_MINUTES", 15),
  },

  // Team invites: set-password link lifetime and minimum gap between resends.
  invites: {
    expiryHours: getNum("USER_INVITE_EXPIRY_HOURS", 24),
    resendCooldownSeconds: getNum("USER_INVITE_RESEND_COOLDOWN_SECONDS", 120),
  },

  workers: {
    // NOTE: under compose's 10s stop_grace_period; raise both together.
    shutdownTimeoutMs: getNum("WORKER_SHUTDOWN_TIMEOUT_MS", 8000),
  },

  redis: {
    url: get("REDIS_URL", null),
    host: get("REDIS_HOST", "127.0.0.1"),
    port: getNum("REDIS_PORT", 6379),
  },

  // Shared counters across API instances; per-process memory elsewhere.
  rateLimitRedis: get("RATE_LIMIT_REDIS", get("NODE_ENV") === "production" ? "true" : "false") === "true",

  smtp: {
    host: get("SMTP_HOST", "sandbox.smtp.mailtrap.io"),
    port: getNum("SMTP_PORT", 2525),
    user: get("SMTP_USER"),
    pass: get("SMTP_PASS"),
    alertsTo: get("ALERTS_TO"),
    // Suits throttled SMTP sandboxes; raise on a real provider.
    maxConnections: getNum("SMTP_MAX_CONNECTIONS", 1),
    rateLimit: getNum("SMTP_RATE_LIMIT", 1),
    rateDeltaMs: getNum("SMTP_RATE_DELTA_MS", 1000),
    // Optional; only for an SMTP relay that does not DKIM-sign on its own.
    dkim: {
      domainName: get("DKIM_DOMAIN"),
      keySelector: get("DKIM_SELECTOR"),
      privateKey: get("DKIM_PRIVATE_KEY")?.replace(/\\n/g, "\n"),
    },
  },

  emailBrand: {
    fromName: get("EMAIL_FROM_NAME", "Vision Dock"),
    fromEmail: get("EMAIL_FROM", "no-reply@vision-dock.test"),
    supportEmail: get("SUPPORT_EMAIL", "support@vision-dock.test"),
    appName: get("APP_NAME", "Vision Dock"),
    // Admin dashboard base URL, linked from internal-account emails.
    clientUrl: get("CLIENT_URL", "http://localhost:3000"),
    // Storefront base URL, linked from customer-facing emails.
    storefrontUrl: get("STOREFRONT_URL", "http://localhost:5174"),
  },

  push: {
    // VAPID pair: npx web-push generate-vapid-keys. Blank turns push off.
    publicKey: get("PUSH_VAPID_PUBLIC_KEY", ""),
    privateKey: get("PUSH_VAPID_PRIVATE_KEY", ""),
    // Contact the push services may use; a mailto: or https: URL.
    subject: get("PUSH_VAPID_SUBJECT") || `mailto:${get("SUPPORT_EMAIL", "support@vision-dock.test")}`,
    sendConcurrency: getNum("PUSH_SEND_CONCURRENCY", 5),
  },

  payment: {
    // payment.<domain> or <slug>.<domain>; unset falls back to CLIENT_URL.
    linkDomain: get("PAYMENT_LINK_DOMAIN", null),
  },

  // Super admin console: short sessions, optional IP allowlist, purge delay.
  platform: {
    sessionTtl: get("PLATFORM_SESSION_TTL", "1h"),
    allowedIps: (get("PLATFORM_ALLOWED_IPS", "") || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
    archiveGraceDays: getNum("PLATFORM_ARCHIVE_GRACE_DAYS", 30),
    purgeSweepIntervalHours: getNum("PLATFORM_PURGE_SWEEP_INTERVAL_HOURS", 24),
    // Linked from submission emails; the console's own origin.
    consoleUrl: get("ADMIN_CONSOLE_URL", "http://localhost:5176"),
    // Public origin of the onboarding form (the dashboard app).
    onboardingUrl: get("ONBOARDING_URL", get("CLIENT_URL", "http://localhost:3000")),
    // Defaults until changed in the console's System Settings.
    impersonationMinutes: getNum("PLATFORM_IMPERSONATION_MINUTES", 30),
    onboardingLinkDays: getNum("PLATFORM_ONBOARDING_LINK_DAYS", 14),
  },

  cors: {
    // comma-separated list like: http://localhost:3000,https://staging.example.com
    allowedOrigins: (get("CORS_ALLOWED_ORIGINS", "") || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
  },

  uploads: {
    // Relative to this file so the path doesn't depend on the process cwd.
    dir: get("UPLOADS_DIR", path.join(__dirname, "../../uploads")),
    url: get("UPLOADS_URL", "http://localhost:7000/uploads"),
  },

  ebay: {
    // Shared eBay app credentials; seller data lives on each ChannelConnection.
    clientId: get("EBAY_CLIENT_ID", null),
    clientSecret: get("EBAY_CLIENT_SECRET", null),
    // Global override (e.g. a proxy); unset lets each tenant's sandbox flag decide.
    apiBaseUrl: get("EBAY_API_BASE_URL"),
    taxonomyBaseUrl: get("EBAY_TAXONOMY_BASE_URL"),
    // eBay "RuName" registered in the Developer Portal, not a literal URL.
    redirectUri: get("EBAY_REDIRECT_URI", null),
    // Marketplace account deletion: both must match the Developer Portal.
    deletionEndpoint: get("EBAY_DELETION_ENDPOINT", null),
    deletionVerificationToken: get("EBAY_DELETION_VERIFICATION_TOKEN", null),
  },

  google: {
    // Shared app credentials; seller-specific data lives on ChannelConnection.
    clientId: get("GOOGLE_CLIENT_ID", null),
    clientSecret: get("GOOGLE_CLIENT_SECRET", null),
    // A literal redirect URL registered in the Google Cloud Console.
    redirectUri: get("GOOGLE_REDIRECT_URI", null),
  },

  meta: {
    // Shared Meta app credentials; tenant tokens live on ChannelConnection.
    appId: get("META_APP_ID", null),
    appSecret: get("META_APP_SECRET", null),
    redirectUri: get("META_REDIRECT_URI", null),
    // Login for Business configuration that issues a system-user token.
    loginConfigId: get("META_LOGIN_CONFIG_ID", null),
    // Off shows "Coming soon": only App Roles can connect until App Review.
    enabled: get("META_ENABLED", "false") === "true",
    // The one place the Graph API version is pinned.
    graphVersion: get("META_GRAPH_VERSION", "") || "v26.0",
    graphHost: get("META_GRAPH_HOST", "https://graph.facebook.com"),
    dialogHost: get("META_DIALOG_HOST", "https://www.facebook.com"),
  },

  channels: {
    syncLogTtlDays: getNum("CHANNEL_SYNC_LOG_TTL_DAYS", 30),
    // Off by default: full syncs would flood the log; failures are always logged.
    logSuccesses: get("CHANNEL_LOG_SUCCESSES", "false") === "true",
    // Consecutive transport/auth failures before a platform's queue is paused.
    circuitBreakerThreshold: getNum("CHANNEL_CIRCUIT_BREAKER_THRESHOLD", 10),
    debounceMs: getNum("CHANNEL_SYNC_DEBOUNCE_MS", 5000),
    // Listings per syncBatch cursor chunk; modest so one publish stays bounded.
    batchChunkSize: getNum("CHANNEL_BATCH_CHUNK_SIZE", 500),
    // Per-platform Bull limiter; eBay is unthrottled unless EBAY_QUEUE_RATE_*.
    rateLimits: {
      ebay:
        getNum("EBAY_QUEUE_RATE_MAX", 0) > 0
          ? { max: getNum("EBAY_QUEUE_RATE_MAX", 0), duration: getNum("EBAY_QUEUE_RATE_DURATION_MS", 1000) }
          : null,
    },
    // Re-push before channels expire listings (Google: 30 days); adapter opt-in.
    refreshIntervalDays: getNum("CHANNEL_REFRESH_INTERVAL_DAYS", 25),
    refreshSweepIntervalHours: getNum("CHANNEL_REFRESH_SWEEP_INTERVAL_HOURS", 24),
    // Checked at sweep time, so flipping it takes effect without a restart.
    refreshSweepEnabled: get("CHANNEL_REFRESH_SWEEP_ENABLED", "true") === "true",
    // Async channels: first batch-status check delay, doubled per attempt.
    batchStatusPollMs: getNum("CHANNEL_BATCH_STATUS_POLL_MS", 30_000),
    // Checks before an unfinished async batch errors its listings.
    batchStatusMaxAttempts: getNum("CHANNEL_BATCH_STATUS_MAX_ATTEMPTS", 8),
    // Local testing only; utils/devImageFallback refuses it in production.
    devImageFallback: get("CHANNEL_DEV_IMAGE_FALLBACK", "false") === "true",
    // Placeholder for every channel; blank uses DEV_FALLBACK_IMAGE (800x800).
    devFallbackImageUrl: get("CHANNEL_DEV_FALLBACK_IMAGE_URL", ""),
  },

  inventory: {
    // Frequent enough that no tenant's configured digest minute is skipped.
    digestSweepIntervalMinutes: getNum("INVENTORY_DIGEST_SWEEP_INTERVAL_MINUTES", 5),
    // Checked at sweep time, so flipping it takes effect without a restart.
    digestSweepEnabled: get("INVENTORY_DIGEST_SWEEP_ENABLED", "true") === "true",
  },

  reports: {
    sweepIntervalMinutes: getNum("REPORT_SWEEP_INTERVAL_MINUTES", 5),
    // Checked at sweep time, so flipping it takes effect without a restart.
    sweepEnabled: get("REPORT_SWEEP_ENABLED", "true") === "true",
  },

  orders: {
    // How often overdue account invoices are checked for a new alert.
    overdueSweepIntervalMinutes: getNum("ORDER_OVERDUE_SWEEP_INTERVAL_MINUTES", 60),
    // Checked at sweep time, so flipping it takes effect without a restart.
    overdueSweepEnabled: get("ORDER_OVERDUE_SWEEP_ENABLED", "true") === "true",
  },
  chat: {
    // A thread with no customer or staff line for this long closes itself.
    inactivityHours: getNum("CHAT_INACTIVITY_HOURS", 48),
    inactivitySweepIntervalMinutes: getNum("CHAT_INACTIVITY_SWEEP_INTERVAL_MINUTES", 15),
    inactivitySweepEnabled: get("CHAT_INACTIVITY_SWEEP_ENABLED", "true") === "true",
  },

  campaigns: {
    // This API's public origin; unsubscribe links in campaign mail point here.
    publicApiUrl: get("API_PUBLIC_URL", `http://localhost:${getNum("PORT", 7000)}`),
    sweepIntervalMinutes: getNum("CAMPAIGN_SWEEP_INTERVAL_MINUTES", 1),
    sweepEnabled: get("CAMPAIGN_SWEEP_ENABLED", "true") === "true",
    // Low on purpose: mailer transports already rate-limit per connection.
    sendConcurrency: getNum("CAMPAIGN_SEND_CONCURRENCY", 2),
    // Plain SMTP mailboxes cap daily volume; a bulk provider lifts this.
    maxRecipients: getNum("CAMPAIGN_MAX_RECIPIENTS", 500),
    // A tenant's own Mailjet is a bulk provider, so its sends go far higher.
    mailjetMaxRecipients: getNum("CAMPAIGN_MAILJET_MAX_RECIPIENTS", 50000),
    // Follow-ups are due by the day, so a frequent sweep isn't needed.
    followUpSweepIntervalMinutes: getNum("FOLLOW_UP_SWEEP_INTERVAL_MINUTES", 15),
    // Cart reminders are due by the hour, so this sweep runs more often.
    automationSweepIntervalMinutes: getNum("AUTOMATION_SWEEP_INTERVAL_MINUTES", 10),
  },

  stripe: {
    // BYOK: each tenant supplies its own Stripe keys; only currency is global.
    currency: get("STRIPE_CURRENCY", "aud"),
    // Non-production fallback for `stripe listen`, tried after the tenant's secret.
    devWebhookSecret: get("STRIPE_DEV_WEBHOOK_SECRET", null),
  },

  typesense: {
    // One shared cluster; tenants share a collection scoped by tenant_id.
    host: get("TYPESENSE_HOST", "localhost"),
    port: getNum("TYPESENSE_PORT", 8108),
    protocol: get("TYPESENSE_PROTOCOL", "http"),
    apiKey: get("TYPESENSE_API_KEY", "xyz"),
    connectionTimeoutSeconds: getNum("TYPESENSE_TIMEOUT_SECONDS", 5),
  },
};

assertSecureConfig(config);

module.exports = config;
