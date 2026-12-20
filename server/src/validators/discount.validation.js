// validators/discount.validation.js

const Joi = require("joi");
const {
  DISCOUNT_TYPE,
  DISCOUNT_SCOPE,
  PROMO_CODE_PATTERN,
  MAX_ORDER_NUMBER,
  ONE_TIME_DISCOUNT,
  ONE_TIME_DISCOUNT_STATUS,
} = require("../constants/discount.constants");

const objectId = Joi.string().hex().length(24);

const promoCode = Joi.string()
  .trim()
  .uppercase()
  .pattern(PROMO_CODE_PATTERN)
  .messages({ "string.pattern.base": "Code must be 3-24 letters, numbers, . - or _" });

// Shape only, cross-field rules (code vs automatic, dates) live in the service.
const discountFields = {
  name: Joi.string().trim().min(1).max(80),
  code: promoCode.allow("", null),
  is_automatic: Joi.boolean(),
  discount_type: Joi.string().valid(...Object.values(DISCOUNT_TYPE)),
  discount_value: Joi.number().min(0).max(100000),
  minimum_order: Joi.number().min(0).max(1000000),
  scope: Joi.string().valid(...Object.values(DISCOUNT_SCOPE)),
  category_ids: Joi.array().items(objectId).max(100),
  starts_at: Joi.date().iso().allow(null),
  ends_at: Joi.date().iso().allow(null),
  usage_limit: Joi.number().integer().min(1).allow(null),
  once_per_customer: Joi.boolean(),
  min_order_number: Joi.number().integer().min(1).max(MAX_ORDER_NUMBER).allow(null),
  max_order_number: Joi.number().integer().min(1).max(MAX_ORDER_NUMBER).allow(null),
  active: Joi.boolean(),
};

const byIdParam = { params: Joi.object({ id: objectId.required() }) };

const createDiscount = {
  body: Joi.object({
    ...discountFields,
    name: discountFields.name.required(),
    discount_type: discountFields.discount_type.required(),
  }),
};

const updateDiscount = { ...byIdParam, body: Joi.object(discountFields).min(1) };

const customerEmail = Joi.string().trim().lowercase().email().max(254);

const listOneTime = {
  query: Joi.object({
    status: Joi.string().valid(...Object.values(ONE_TIME_DISCOUNT_STATUS)).allow(""),
    search: Joi.string().trim().max(100).allow(""),
    page: Joi.number().integer().min(1),
    limit: Joi.number().integer().min(1),
  }),
};

const generateOneTime = {
  body: Joi.object({
    minimum_spend: Joi.number()
      .min(0)
      .max(ONE_TIME_DISCOUNT.MIN_SPEND_MAX_CENTS / 100)
      .precision(2)
      .allow(null)
      .default(0),
    discount_type: Joi.string().valid(DISCOUNT_TYPE.PERCENT, DISCOUNT_TYPE.FIXED).default(DISCOUNT_TYPE.PERCENT),
    percent_off: Joi.when("discount_type", {
      is: DISCOUNT_TYPE.PERCENT,
      then: Joi.number().min(ONE_TIME_DISCOUNT.PERCENT_MIN).max(ONE_TIME_DISCOUNT.PERCENT_MAX).precision(2).required(),
      otherwise: Joi.forbidden(),
    }),
    amount_off: Joi.when("discount_type", {
      is: DISCOUNT_TYPE.FIXED,
      then: Joi.number().min(ONE_TIME_DISCOUNT.AMOUNT_MIN).max(ONE_TIME_DISCOUNT.AMOUNT_MAX).precision(2).required(),
      otherwise: Joi.forbidden(),
    }),
    customer_email: customerEmail.allow("", null),
  }),
};

const emailOneTime = { ...byIdParam, body: Joi.object({ email: customerEmail.required() }) };

module.exports = {
  createDiscount,
  updateDiscount,
  byIdParam,
  promoCode,
  discountFields,
  listOneTime,
  generateOneTime,
  emailOneTime,
};
