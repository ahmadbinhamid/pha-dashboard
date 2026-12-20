// services/one-time-discount.service.js
// Dealer side of one-time codes: generate, list, email and disable.

const mongoose = require("mongoose");
const OneTimeDiscount = require("../models/OneTimeDiscount");
const Discount = require("../models/Discount");
const DiscountCode = require("../models/DiscountCode");
const { randomSuffix } = require("./discount-code.service");
const { normalizeEmail, pushEvent, requiredSpendCents } = require("./one-time-discount-checkout.service");
const { getCompanyProfile } = require("./tenant-settings.service");
const { getDefaultStorefrontHost } = require("./domain.service");
const emailService = require("./email/email.service");
const { httpError } = require("../utils/http/httpError");
const { escapeRegex } = require("../utils/regex");
const { formatDollars } = require("../utils/currency");
const { formatOrderNumber } = require("../utils/orderNumberFormat");
const { logger } = require("../loaders/logging");
const config = require("../config");
const {
  DISCOUNT_TYPE,
  ONE_TIME_DISCOUNT,
  ONE_TIME_DISCOUNT_STATUS: STATUS,
  ONE_TIME_DISCOUNT_EVENT: EVENT,
} = require("../constants/discount.constants");

const GENERATE_ATTEMPTS = 5;
const USER_FIELDS = "first_name last_name email";
const ORDER_FIELDS = "order_number order_number_prefix";
const LIST_SELECT = "-events";

const newCode = () => `${ONE_TIME_DISCOUNT.CODE_PREFIX}-${randomSuffix()}`;

// The store's own promo codes win at checkout, so never shadow one.
async function codeTakenInStore(tenantId, code) {
  const [shared, issued] = await Promise.all([
    Discount.exists({ tenant_id: tenantId, code }),
    DiscountCode.exists({ tenant_id: tenantId, code }),
  ]);
  return Boolean(shared || issued);
}

/** Retries a fresh code on collision; the unique index is the final guard. */
async function insertWithFreshCode(fields) {
  for (let attempt = 0; attempt < GENERATE_ATTEMPTS; attempt += 1) {
    const code = newCode();
    if (await codeTakenInStore(fields.tenant_id, code)) continue;
    try {
      return await OneTimeDiscount.create({ ...fields, code });
    } catch (err) {
      if (err?.code !== 11000) throw err;
    }
  }
  throw httpError("Could not generate a unique code, try again", 503);
}

const orderRef = (order) =>
  order ? { _id: order._id, number: formatOrderNumber(order.order_number_prefix, order.order_number) } : null;

const toCents = (dollars) => Math.round(dollars * 100);

/** e.g. "$10" or "10%". */
const discountLabel = (doc) =>
  doc.discount_type === DISCOUNT_TYPE.FIXED ? formatDollars(doc.amount_off_cents) : `${doc.percent_off}%`;

/** API shape: dollars for display, the order as a number to link to. */
function toView(doc) {
  const { minimum_order_cents: cents, amount_off_cents: offCents, redeemed_order_id: order, ...rest } = doc;
  return {
    ...rest,
    discount_type: rest.discount_type ?? DISCOUNT_TYPE.PERCENT,
    amount_off: offCents == null ? null : offCents / 100,
    minimum_spend: (cents ?? 0) / 100,
    redeemed_order_id: order?._id ?? order ?? null,
    redeemed_order: order?._id ? orderRef(order) : null,
  };
}

function listFilter(tenantId, { status, search }) {
  const filter = { tenant_id: tenantId };
  if (status) filter.status = status;
  const term = String(search || "").trim();
  if (term) {
    const re = new RegExp(escapeRegex(term), "i");
    filter.$or = [{ code: re }, { customer_email: re }];
  }
  return filter;
}

async function findOr404(tenantId, id, query = OneTimeDiscount.findOne({ _id: id, tenant_id: tenantId })) {
  if (!mongoose.isValidObjectId(id)) throw httpError("Discount code not found", 404);
  const doc = await query;
  if (!doc) throw httpError("Discount code not found", 404);
  return doc;
}

async function generate(tenantId, user, { discount_type, percent_off, amount_off, minimum_spend, customer_email }) {
  const fixed = discount_type === DISCOUNT_TYPE.FIXED;
  const email = normalizeEmail(customer_email);
  const doc = await insertWithFreshCode({
    tenant_id: tenantId,
    discount_type: fixed ? DISCOUNT_TYPE.FIXED : DISCOUNT_TYPE.PERCENT,
    ...(fixed ? { amount_off_cents: toCents(amount_off) } : { percent_off }),
    minimum_order_cents: toCents(minimum_spend ?? 0),
    customer_email: email,
    created_by: user._id,
    events: [{ type: EVENT.GENERATED, by: user._id, email }],
  });
  logger.info("[one-time-discount] generated", { tenantId: String(tenantId), code: doc.code, by: String(user._id) });
  return getDetail(tenantId, doc._id);
}

async function list(tenantId, { status, search, skip, limit }) {
  const filter = listFilter(tenantId, { status, search });
  const [items, total] = await Promise.all([
    OneTimeDiscount.find(filter)
      .select(LIST_SELECT)
      .sort({ created_at: -1 })
      .skip(skip)
      .limit(limit)
      .populate("created_by", USER_FIELDS)
      .populate("redeemed_order_id", ORDER_FIELDS)
      .lean(),
    OneTimeDiscount.countDocuments(filter),
  ]);
  return { items: items.map(toView), total };
}

async function getDetail(tenantId, id) {
  const doc = await findOr404(
    tenantId,
    id,
    OneTimeDiscount.findOne({ _id: id, tenant_id: tenantId })
      .populate("created_by", USER_FIELDS)
      .populate("disabled_by", USER_FIELDS)
      .populate("events.by", USER_FIELDS)
      .populate("redeemed_order_id", ORDER_FIELDS)
      .lean(),
  );
  return { ...toView(doc), events: [...doc.events].reverse() };
}

// Falls back to the platform shop link when the store has no domain yet.
async function storefrontLink(tenantId) {
  const host = await getDefaultStorefrontHost(tenantId);
  return host ? `https://${host}` : config.emailBrand.storefrontUrl || null;
}

async function sendEmail(tenantId, id, user, { email }) {
  const to = normalizeEmail(email);
  const doc = await findOr404(tenantId, id);
  if (doc.status !== STATUS.AVAILABLE) throw httpError("Only an available code can be emailed", 409);

  const [companyProfile, shopUrl] = await Promise.all([getCompanyProfile(tenantId), storefrontLink(tenantId)]);
  await emailService.sendOneTimeDiscountCode({
    to,
    code: doc.code,
    discount: discountLabel(doc),
    minimumSpend: requiredSpendCents(doc) ? formatDollars(requiredSpendCents(doc)) : null,
    shopUrl,
    companyProfile,
    tenantId,
  });

  const now = new Date();
  await OneTimeDiscount.updateOne(
    { _id: doc._id, tenant_id: tenantId },
    { $set: { customer_email: to, last_emailed_at: now }, $push: pushEvent({ type: EVENT.EMAILED, by: user._id, email: to }) },
  );
  logger.info("[one-time-discount] emailed", { tenantId: String(tenantId), code: doc.code, by: String(user._id) });
  return getDetail(tenantId, doc._id);
}

// An unpaid order holding it keeps its price; the code is just dead after.
async function disable(tenantId, id, user) {
  const doc = await findOr404(tenantId, id);
  const note = doc.reserved_order_id ? "Disabled while held by an unpaid order" : null;
  const updated = await OneTimeDiscount.findOneAndUpdate(
    { _id: doc._id, tenant_id: tenantId, status: STATUS.AVAILABLE },
    {
      $set: { status: STATUS.DISABLED, disabled_at: new Date(), disabled_by: user._id },
      $push: pushEvent({ type: EVENT.DISABLED, by: user._id, order_id: doc.reserved_order_id, note }),
    },
  );
  if (!updated) throw httpError(`This code is already ${doc.status}`, 409);
  logger.info("[one-time-discount] disabled", { tenantId: String(tenantId), code: doc.code, by: String(user._id) });
  return getDetail(tenantId, doc._id);
}

module.exports = { generate, list, getDetail, sendEmail, disable };
