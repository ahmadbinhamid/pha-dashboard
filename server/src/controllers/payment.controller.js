// controllers/payment.controller.js

const orderService = require("../services/order.service");
const paymentService = require("../services/payment.service");
const { createPaymentIntentForOrder } = require("../services/stripe/stripe.payment.service");
const { constructEventWithFallback, handleEvent } = require("../services/stripe/stripe.webhook.service");
const stripeKeysService = require("../services/stripe/stripe.keys.service");
const config = require("../config");
const { logger } = require("../loaders/logging");
const {
  success,
  created,
  notFound,
  badRequest,
  requestfailure,
  systemfailure,
} = require("../utils/http/response");

exports.createIntent = async (req, res) => {
  try {
    // Same guest gate as GET /orders/:id; generic 404 hides order existence
    const order = await orderService.getOrderForGuest(req.body.order_id, req.body.token, req.tenantId);

    const { payment, client_secret, stripe_publishable_key } = await createPaymentIntentForOrder(order);
    return created(res, { payment_id: payment._id, client_secret, stripe_publishable_key });
  } catch (err) {
    if (err.status === 404) return notFound(res, err.message);
    if (err.status) return requestfailure(res, err);
    return systemfailure(res, err);
  }
};

// Same filter keys for the list and its stats, so the cards match the rows.
function paymentListFilters(query) {
  const { status, method, from, to, search } = query;
  return { status, method, from, to, search };
}

exports.listPayments = async (req, res) => {
  try {
    const { page, limit, skip } = req.pagination;
    const result = await paymentService.listPayments({ page, limit, skip, ...paymentListFilters(req.query) }, req.tenantId);
    return success(res, result);
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.getPaymentStats = async (req, res) => {
  try {
    return success(res, await paymentService.getPaymentStats(paymentListFilters(req.query), req.tenantId));
  } catch (err) {
    return systemfailure(res, err);
  }
};

exports.getPayment = async (req, res) => {
  try {
    const payment = await paymentService.getPaymentWithRefunds(req.params.id, req.tenantId);
    if (!payment) return notFound(res, "Payment not found");
    return success(res, payment);
  } catch (err) {
    return systemfailure(res, err);
  }
};

// BYOK: shared URL; `?wt=` picks the tenant whose secret verifies the signature
exports.handleWebhook = async (req, res) => {
  const { wt } = req.query;
  if (!wt) return badRequest(res, "Missing wt");

  const resolved = await stripeKeysService.findByWebhookToken(wt);
  if (!resolved) return notFound(res, "Webhook not configured");
  const { tenant, webhookSecret } = resolved;

  // Local `stripe listen` signs with the dev secret; localhost has no endpoint.
  const devSecret = config.env === "production" ? null : config.stripe.devWebhookSecret;
  const candidateSecrets = [webhookSecret, devSecret].filter(Boolean);
  if (!candidateSecrets.length) return notFound(res, "Webhook not configured");

  const signature = req.headers["stripe-signature"];

  let event;
  try {
    event = constructEventWithFallback(req.rawBody, signature, candidateSecrets);
  } catch (err) {
    logger.warn(`[payment.controller] Stripe signature verification failed: ${err.message}`);
    return badRequest(res, "Invalid signature");
  }

  // Ack only after processing: Stripe never retries a 200 but does retry a 500.
  try {
    await handleEvent(event, tenant._id);
    return success(res, { received: true });
  } catch (err) {
    logger.error("[payment.controller] webhook processing error", {
      error: err.message,
      stack: err.stack,
    });
    return systemfailure(res, err);
  }
};
