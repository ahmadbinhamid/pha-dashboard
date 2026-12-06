// validators/payment.validation.js

const Joi = require("joi");
const { PAYMENT_STATUS, PAYMENT_METHOD_FILTERS } = require("../constants/payment.constants");

const createIntent = {
  body: Joi.object({
    order_id: Joi.string().hex().length(24).required(),
    // Guest token as in GET /orders/:id; a bare order_id is guessable.
    token: Joi.string().required(),
  }),
};

const byIdParam = {
  params: Joi.object({ id: Joi.string().hex().length(24).required() }),
};

const listPayments = {
  query: Joi.object({
    search: Joi.string().trim().max(200).allow(""),
    status: Joi.string()
      .valid(...Object.values(PAYMENT_STATUS))
      .allow(""),
    method: Joi.string()
      .valid(...PAYMENT_METHOD_FILTERS)
      .allow(""),
    from: Joi.date().iso(),
    to: Joi.date().iso(),
  }),
};

module.exports = { createIntent, byIdParam, listPayments };
