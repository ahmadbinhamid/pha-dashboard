// validators/payment.validation.js

const Joi = require("joi");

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
    status: Joi.string().allow(""),
  }),
};

module.exports = { createIntent, byIdParam, listPayments };
