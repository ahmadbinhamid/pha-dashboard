// validators/order.validation.js

const Joi = require("joi");
const {
  ORDER_STATUS,
  ORDER_CHANNEL,
  ORDER_DELIVERY_METHOD,
  STOREFRONT_DELIVERY_METHODS,
  ORDER_FULFILLMENT_STATUS,
  ORDER_PAYMENT_STATUS,
  CUSTOM_ORDER_ITEM_NAME_MAX,
  ORDER_REFERENCE_NUMBER_MAX,
} = require("../constants/order.constants");
const { ORDER_PAYMENT_CHOICE, PAYMENT_METHOD, PAYMENT_VOID_REASON_MAX } = require("../constants/payment.constants");
const { ADDRESS_TYPE } = require("../constants/shipping.constants");
const { PRODUCT_CONDITION, PRODUCT_AUTHENTICITY } = require("../constants/product.constants");
const { promoCode } = require("./discount.validation");

const addressSchema = Joi.object({
  address: Joi.string().trim().min(1).required(),
  suburb: Joi.string().trim().min(1).required(),
  state: Joi.string().trim().min(1).required(),
  postcode: Joi.string().trim().min(1).required(),
  // Residential or business, prices calculated shipping at checkout.
  address_type: Joi.string().valid(...Object.values(ADDRESS_TYPE)).allow(null),
});

const createOrder = {
  body: Joi.object({
    items: Joi.array()
      .items(
        Joi.object({
          product: Joi.string().hex().length(24).required(),
          variant: Joi.string().hex().length(24).allow(null).default(null),
          quantity: Joi.number().integer().min(1).required(),
        }),
      )
      .min(1)
      .required(),
    customer: Joi.object({
      name: Joi.string().trim().min(1).required(),
      email: Joi.string().trim().email().required(),
      phone: Joi.string().trim().min(1).required(),
    }).required(),
    delivery_method: Joi.string()
      .valid(...STOREFRONT_DELIVERY_METHODS)
      .default(ORDER_DELIVERY_METHOD.DELIVERY),
    // Pickup has no address, forbid both rather than ignore stale form data.
    shipping_address: Joi.when("delivery_method", {
      is: ORDER_DELIVERY_METHOD.PICKUP,
      then: Joi.forbidden(),
      otherwise: addressSchema.required(),
    }),
    billing_address: Joi.when("delivery_method", {
      is: ORDER_DELIVERY_METHOD.PICKUP,
      then: Joi.forbidden(),
      otherwise: addressSchema.allow(null).default(null),
    }),
    // Any discount code, priced server-side, never trusted.
    promo_code: promoCode.allow("", null),
    // The checkout's "email me offers" box.
    marketing_opt_in: Joi.boolean().default(false),
  }),
};

// Storefront cart preview: which discount applies and how much it takes off.
const discountQuote = {
  body: Joi.object({
    items: Joi.array()
      .items(
        Joi.object({
          product: Joi.string().hex().length(24).required(),
          variant: Joi.string().hex().length(24).allow(null).default(null),
          quantity: Joi.number().integer().min(1).required(),
        }),
      )
      .min(1)
      .max(100)
      .required(),
    promo_code: promoCode.allow("", null),
    shipping_cents: Joi.number().integer().min(0).default(0),
    customer_email: Joi.string().trim().email().allow("", null),
  }),
};

const byIdParam = {
  params: Joi.object({ id: Joi.string().hex().length(24).required() }),
  query: Joi.object({ token: Joi.string().required() }),
};

// ── Admin ──

const listOrders = {
  query: Joi.object({
    search: Joi.string().trim().allow(""),
    status: Joi.string()
      .valid(...Object.values(ORDER_STATUS))
      .allow(""),
    channel: Joi.string()
      .valid(...Object.values(ORDER_CHANNEL))
      .allow(""),
    delivery_method: Joi.string()
      .valid(...Object.values(ORDER_DELIVERY_METHOD))
      .allow(""),
    fulfillment_status: Joi.string()
      .valid(...Object.values(ORDER_FULFILLMENT_STATUS))
      .allow(""),
    payment_status: Joi.string()
      .valid(...Object.values(ORDER_PAYMENT_STATUS))
      .allow(""),
    // Account invoices past their due date and not fully paid.
    overdue: Joi.boolean(),
  }),
};

const adminByIdParam = {
  params: Joi.object({ id: Joi.string().hex().length(24).required() }),
};

// Customer-facing note for this specific line.
const lineNoteSchema = Joi.string().trim().allow("", null).default(null);

const catalogueLineSchema = Joi.object({
  product: Joi.string().hex().length(24).required(),
  variant: Joi.string().hex().length(24).allow(null).default(null),
  quantity: Joi.number().integer().min(1).required(),
  discount_amount: Joi.number().min(0).default(0),
  note: lineNoteSchema,
});

// Optional invoice chips on a custom line; null leaves the chip off.
const customLineConditionSchema = Joi.string().valid(...Object.values(PRODUCT_CONDITION)).allow(null);
const customLineAuthenticitySchema = Joi.string().valid(...Object.values(PRODUCT_AUTHENTICITY)).allow(null);
const customLineNameSchema = Joi.string().trim().min(1).max(CUSTOM_ORDER_ITEM_NAME_MAX);

// Order-only line typed in at POS, prices are dollars, shipping is per unit.
const customLineSchema = Joi.object({
  is_custom: Joi.valid(true).required(),
  name: customLineNameSchema.required(),
  condition: customLineConditionSchema.default(null),
  authenticity: customLineAuthenticitySchema.default(null),
  unit_price: Joi.number().greater(0).required(),
  shipping_cost: Joi.number().min(0).default(0),
  quantity: Joi.number().integer().min(1).default(1),
  discount_amount: Joi.number().min(0).default(0),
  note: lineNoteSchema,
});

const isCustomLine = Joi.object({ is_custom: Joi.valid(true).required() }).unknown();
// Catalogue or custom line, exactly as manual order creation accepts.
const orderLineSchema = Joi.alternatives().conditional(isCustomLine, {
  then: customLineSchema,
  otherwise: catalogueLineSchema,
});
// The order __v the client loaded, a mismatch is a 409.
const orderVersion = Joi.number().integer().min(0);

// Staff-entered order number; blank or null clears it.
const referenceNumberSchema = Joi.string().trim().max(ORDER_REFERENCE_NUMBER_MAX).allow("", null);

// Counter sale for a known customer: line discounts and an amount paid.
const createManualOrder = {
  body: Joi.object({
    customer_id: Joi.string().hex().length(24).required(),
    items: Joi.array().items(orderLineSchema).min(1).required(),
    delivery_method: Joi.string()
      .valid(...Object.values(ORDER_DELIVERY_METHOD))
      .default(ORDER_DELIVERY_METHOD.PICKUP),
    shipping_address: Joi.when("delivery_method", {
      is: ORDER_DELIVERY_METHOD.PICKUP,
      then: Joi.forbidden(),
      otherwise: addressSchema.required(),
    }),
    billing_address: Joi.when("delivery_method", {
      is: ORDER_DELIVERY_METHOD.PICKUP,
      then: Joi.forbidden(),
      otherwise: addressSchema.allow(null).default(null),
    }),
    // Customer-facing note for the whole order.
    note: Joi.string().trim().allow("", null).default(null),
    reference_number: referenceNumberSchema.default(null),
    // payment_link collects nothing now, cash/transfer may record an amount.
    payment_method: Joi.string()
      .valid(...Object.values(ORDER_PAYMENT_CHOICE))
      .required(),
    // Dollars collected now, omitted or 0 leaves the whole invoice owing.
    amount_paid: Joi.number().min(0).default(0),
    // Dollars, overrides the per-item shipping sum. Only charged on delivery.
    shipping_cost: Joi.number().min(0),
  }),
};

// Tracking fields depend on delivery_method, so the service checks them.
const sendOrderEmail = {
  params: Joi.object({ id: Joi.string().hex().length(24).required() }),
  body: Joi.object({
    tracking_number: Joi.string().trim().min(1),
    carrier_name: Joi.string().trim().min(1),
  }),
};

const generatePaymentLink = {
  params: Joi.object({ id: Joi.string().hex().length(24).required() }),
};

const sendPaymentLinkEmail = {
  params: Joi.object({ id: Joi.string().hex().length(24).required() }),
};

// Fulfilment only, payment_status is always derived from payments.
const updateOrderStatus = {
  params: Joi.object({ id: Joi.string().hex().length(24).required() }),
  body: Joi.object({
    status: Joi.string()
      .valid(...Object.values(ORDER_FULFILLMENT_STATUS))
      .required(),
  }),
};

// Follow-up cash/transfer payment, the service checks the balance.
const recordPayment = {
  params: Joi.object({ id: Joi.string().hex().length(24).required() }),
  body: Joi.object({
    payment_method: Joi.string()
      .valid(...Object.values(PAYMENT_METHOD))
      .required(),
    amount: Joi.number().greater(0).required(), // dollars
  }),
};

const voidPayment = {
  params: Joi.object({
    id: Joi.string().hex().length(24).required(),
    paymentId: Joi.string().hex().length(24).required(),
  }),
  body: Joi.object({
    reason: Joi.string().trim().min(1).max(PAYMENT_VOID_REASON_MAX).required(),
  }),
};

// Line price fix on eBay/manual orders, the service rejects storefront.
const updateOrderItemPrice = {
  params: Joi.object({
    id: Joi.string().hex().length(24).required(),
    itemIndex: Joi.number().integer().min(0).required(),
  }),
  body: Joi.object({
    unit_price: Joi.number().greater(0).required(), // dollars
    version: orderVersion,
  }),
};

// Amount limits need the order itself, so the service checks them.
const updateOrderShippingCost = {
  params: Joi.object({ id: Joi.string().hex().length(24).required() }),
  body: Joi.object({
    shipping_cost: Joi.number().min(0).required(), // dollars
    // Optional for older clients, when sent, a stale one is a 409.
    version: orderVersion,
  }),
};

// Line discount fix, the service checks it against the line subtotal.
const updateOrderItemDiscount = {
  params: Joi.object({
    id: Joi.string().hex().length(24).required(),
    itemIndex: Joi.number().integer().min(0).required(),
  }),
  body: Joi.object({
    discount_amount: Joi.number().min(0).required(), // dollars
    version: orderVersion,
  }),
};

const updateOrderReferenceNumber = {
  params: Joi.object({ id: Joi.string().hex().length(24).required() }),
  body: Joi.object({
    reference_number: referenceNumberSchema,
  }),
};

const addOrderNote = {
  params: Joi.object({ id: Joi.string().hex().length(24).required() }),
  body: Joi.object({
    text: Joi.string().trim().min(1).required().messages({
      "string.empty": "Note text is required",
      "any.required": "Note text is required",
    }),
  }),
};

// Edits the order's own customer snapshot, not the linked Customer.
const updateOrderCustomerDetails = {
  params: Joi.object({ id: Joi.string().hex().length(24).required() }),
  body: Joi.object({
    customer: Joi.object({
      name: Joi.string().trim().min(1),
      email: Joi.string().trim().email().allow("", null),
      phone: Joi.string().trim().allow("", null),
    }),
    // Pickup has no address, the service knows the method, so just omit.
    shipping_address: addressSchema,
    billing_address: addressSchema.allow(null),
  }),
};

const orderItemParams = Joi.object({
  id: Joi.string().hex().length(24).required(),
  itemId: Joi.string().hex().length(24).required(),
});

// Line edits always carry the version the client loaded.
const addOrderItem = {
  params: Joi.object({ id: Joi.string().hex().length(24).required() }),
  body: Joi.object({ version: orderVersion.required(), item: orderLineSchema.required() }),
};

const updateOrderItemQuantity = {
  params: orderItemParams,
  body: Joi.object({ version: orderVersion.required(), quantity: Joi.number().integer().min(1).required() }),
};

// DELETE has no body, so the version rides in the query string.
const removeOrderItem = {
  params: orderItemParams,
  query: Joi.object({ version: orderVersion.required() }),
};

// Descriptive fields of a custom line, editable after payment too.
const updateCustomItemDetails = {
  params: orderItemParams,
  body: Joi.object({
    version: orderVersion.required(),
    name: customLineNameSchema.required(),
    condition: customLineConditionSchema.required(),
    authenticity: customLineAuthenticitySchema.required(),
  }),
};

module.exports = {
  addOrderItem,
  updateOrderItemQuantity,
  removeOrderItem,
  updateCustomItemDetails,
  createOrder,
  discountQuote,
  byIdParam,
  listOrders,
  adminByIdParam,
  sendOrderEmail,
  createManualOrder,
  generatePaymentLink,
  sendPaymentLinkEmail,
  updateOrderStatus,
  recordPayment,
  voidPayment,
  addOrderNote,
  updateOrderCustomerDetails,
  updateOrderReferenceNumber,
  updateOrderItemPrice,
  updateOrderShippingCost,
  updateOrderItemDiscount,
};
