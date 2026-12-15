// middlewares/rateLimit.js
// Abuse guards for free-to-call endpoints, keyed by client IP by default.

const { rateLimit, ipKeyGenerator } = require("express-rate-limit");
const config = require("../config");
const { redisStore } = require("../utils/rateLimitStore");

const tooManyRequests = (message) => (req, res) =>
  res.status(429).json({ status: "Fail", systemfailure: false, message, data: null });

const FIFTEEN_MINUTES = 15 * 60 * 1000;
const TRY_LATER = "Too many attempts. Please try again in 15 minutes.";

const ipKey = (req) => ipKeyGenerator(req.ip);

// NOTE: fails open if Redis is down; refusing every login would be worse.
function limiter(name, { windowMs, max, message, ...options }) {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: ipKey,
    handler: tooManyRequests(message),
    ...(config.rateLimitRedis && { store: redisStore(name), passOnStoreError: true }),
    ...options,
  });
}

// IP + normalised email so a shared shop IP isn't one bucket, IP if no email.
function ipEmailKey(req) {
  const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
  return email ? `${ipKey(req)}|${email}` : ipKey(req);
}

// Each call is its own counter, so one route's failures never starve another.
function authLimiter(name, { max, keyGenerator = ipKey, failuresOnly = true, message = TRY_LATER }) {
  return limiter(name, { windowMs: FIFTEEN_MINUTES, max, keyGenerator, skipSuccessfulRequests: failuresOnly, message });
}

// 5 failures per account: OWASP guidance for credential guessing.
const loginAccountLimiter = authLimiter("login-account", { max: 5, keyGenerator: ipEmailKey });
// 50 failures per IP: stops one source spraying many accounts.
const loginNetworkLimiter = authLimiter("login-network", {
  max: 50,
  message: "Too many login attempts from this network. Please try again in 15 minutes.",
});
// Per IP; the per-account guess limit lives in login-code.service.
const otpVerifyLimiter = authLimiter("otp-verify", { max: 20 });
// Every request counts: each one sends an email, success or not.
const otpResendLimiter = authLimiter("otp-resend", { max: 10, failuresOnly: false });
// NOTE: counts every request, forgot-password answers 200 for unknown emails.
const forgotPasswordLimiter = authLimiter("forgot-password", { max: 5, keyGenerator: ipEmailKey, failuresOnly: false });
// Token guessing, the body carries no email, so per IP.
const passwordResetLimiter = authLimiter("password-reset", { max: 10 });
// Account creation and invite activation keep login's old per-IP limits.
const signupLimiter = authLimiter("signup", { max: 5 });
const inviteActivateLimiter = authLimiter("invite-activate", { max: 5 });
const inviteLookupLimiter = authLimiter("invite-lookup", { max: 20 });

// Console: stricter than tenant login; a superadmin account is the crown jewel.
const platformLoginLimiter = authLimiter("platform-login", { max: 5, keyGenerator: ipEmailKey });
// The verify body carries a pending token, not an email, so per IP.
const platformOtpLimiter = authLimiter("platform-otp", { max: 5 });
// Password re-entry on destructive actions, per signed-in superadmin.
const platformConfirmLimiter = authLimiter("platform-confirm", {
  max: 5,
  keyGenerator: (req) => req.user?._id?.toString() || ipKey(req),
});
// Password re-entry inside a signed-in dashboard session.
const confirmSelfLimiter = authLimiter("confirm-self", {
  max: 10,
  keyGenerator: (req) => req.user?._id?.toString() || ipKey(req),
});
// 1 min / 300: a busy console session, never a scraper.
const platformApiLimiter = limiter("platform-api", {
  windowMs: 60 * 1000,
  max: 300,
  message: "Too many requests. Please slow down.",
});

// 1 min / 10 attempts: payment intent creation is cheap to spam otherwise.
const paymentLimiter = limiter("payment", {
  windowMs: 60 * 1000,
  max: 10,
  keyGenerator: (req) => req.user?._id?.toString() || ipKeyGenerator(req.ip),
  message: "Too many payment requests. Please slow down.",
});

// 1 hour / 5 attempts: the public form queues a real email send.
const publicFormLimiter = limiter("public-form", {
  windowMs: 60 * 60 * 1000,
  max: 5,
  message: "Too many requests. Please try again later.",
});

// 1 hour / 10: each storefront enquiry emails the store; stops floods.
const inquiryLimiter = limiter("inquiry", {
  windowMs: 60 * 60 * 1000,
  max: 10,
  message: "Too many enquiries. Please try again later or call us.",
});

// 1 hour / 10 new chats per IP: each one can email the store.
const chatStartLimiter = limiter("chat-start", {
  windowMs: 60 * 60 * 1000,
  max: 10,
  message: "Too many chats started. Please try again later or call us.",
});

// 1 min / 30 lines per IP: faster than anyone types, slower than a script.
const chatMessageLimiter = limiter("chat-message", {
  windowMs: 60 * 1000,
  max: 30,
  message: "You're sending messages too quickly. Please wait a moment.",
});

// 15 min / 20 orders: generous for payment retries and carrier-grade NAT.
const guestOrderLimiter = limiter("guest-order", {
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: "Too many orders. Please try again in 15 minutes.",
});

// Cart previews re-quote as the shopper edits, looser than order creation.
const discountQuoteLimiter = limiter("discount-quote", {
  windowMs: 15 * 60 * 1000,
  max: 120,
  message: "Too many promo code checks. Please try again shortly.",
});

// 15 min / 30 saves per IP: each save can add a contact, so cap scripts.
const checkoutCaptureLimiter = limiter("checkout-capture", {
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: "Too many requests. Please try again shortly.",
});

// 15 min / 20 signups per IP: each can email a code and add a contact.
const newsletterLimiter = limiter("newsletter", {
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: "Too many signups. Please try again in 15 minutes.",
});

// 15 min / 120: every quote calls the store's paid carrier account.
const shippingQuoteLimiter = limiter("shipping-quote", {
  windowMs: 15 * 60 * 1000,
  max: 120,
  message: "Too many shipping quotes. Please try again shortly.",
});

// 15 min / 100 per IP: links from emails, so guessing tokens gets nowhere.
const emailLinkLimiter = limiter("email-link", {
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: "Too many requests. Please try again shortly.",
});

module.exports = {
  newsletterLimiter,
  shippingQuoteLimiter,
  emailLinkLimiter,
  checkoutCaptureLimiter,
  loginAccountLimiter,
  loginNetworkLimiter,
  otpVerifyLimiter,
  otpResendLimiter,
  forgotPasswordLimiter,
  passwordResetLimiter,
  signupLimiter,
  inviteActivateLimiter,
  inviteLookupLimiter,
  paymentLimiter,
  publicFormLimiter,
  inquiryLimiter,
  chatStartLimiter,
  chatMessageLimiter,
  guestOrderLimiter,
  discountQuoteLimiter,
  confirmSelfLimiter,
  platformLoginLimiter,
  platformOtpLimiter,
  platformConfirmLimiter,
  platformApiLimiter,
};
