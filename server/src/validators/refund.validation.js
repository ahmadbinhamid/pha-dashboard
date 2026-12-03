// validators/refund.validation.js
// Client sends items and quantities, never money; the server derives cents.

const Joi = require("joi");
const { REFUND_REASON } = require("../constants/refund.constants");

const byIdParam = {
  params: Joi.object({ id: Joi.string().hex().length(24).required() }),
};

const getRefundable = byIdParam;
const listRefunds = byIdParam;

const refundLine = Joi.object({
  order_item_id: Joi.string().hex().length(24).required(),
  quantity: Joi.number().integer().min(1).required(),
  restock: Joi.boolean().default(false),
});

const paymentAllocation = Joi.object({
  payment_id: Joi.string().hex().length(24).required(),
  amount: Joi.number().integer().min(1).required(), // cents
});

const createRefund = {
  params: Joi.object({ id: Joi.string().hex().length(24).required() }), // order id
  body: Joi.object({
    idempotency_key: Joi.string().trim().min(1).required(),
    scope: Joi.string().valid("full_order", "line_items", "amount").required(),

    // Rejected, not silently ignored, outside scope "amount".
    amount: Joi.number().integer().min(1).when("scope", {
      is: "amount",
      then: Joi.required(),
      otherwise: Joi.forbidden(),
    }),

    // full_order derives its lines server-side from all refundable quantities.
    lines: Joi.array()
      .items(refundLine)
      .unique("order_item_id")
      .when("scope", {
        is: "line_items",
        then: Joi.array().min(1).required(),
        otherwise: Joi.forbidden(),
      }),

    // Only used by full_order and ignored otherwise, so not .when()-gated.
    refund_shipping: Joi.boolean().default(false),
    restock_all: Joi.boolean().default(false),

    adjustment_amount: Joi.number().integer().default(0), // signed cents
    reason: Joi.string()
      .valid(...Object.values(REFUND_REASON))
      .required(),
    internal_note: Joi.string().trim().allow("", null).default(null),

    // Optional: the server auto-allocates across the order's payments.
    payment_allocations: Joi.array().items(paymentAllocation).min(1),

    // Enforced in refund.service#createRefund once eBay allocations are known.
    ebay_refund_confirmed: Joi.boolean().default(false),
  }),
};

const voidRefund = {
  params: Joi.object({ id: Joi.string().hex().length(24).required() }), // refund id
  body: Joi.object({
    reason: Joi.string().trim().min(1).required(),
    // Needed to void settled Stripe money: voiding only updates our books.
    force: Joi.boolean().default(false),
  }),
};

const retryRestock = {
  params: Joi.object({ id: Joi.string().hex().length(24).required() }), // refund id
};

module.exports = { getRefundable, listRefunds, createRefund, voidRefund, retryRestock };
