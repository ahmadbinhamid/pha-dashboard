// routes/order.routes.js

const router = require("express").Router();
const asyncHandler = require("../middlewares/asyncHandler");
const { auth, requirePermission } = require("../middlewares/auth");
const { resolveGuestTenant } = require("../middlewares/tenant");
const { guestOrderLimiter, discountQuoteLimiter } = require("../middlewares/rateLimit");
const validate = require("../middlewares/validate");
const pagination = require("../middlewares/pagination");
const v = require("../validators/order.validation");
const rv = require("../validators/refund.validation");
const ctrl = require("../controllers/order.controller");
const refundCtrl = require("../controllers/refund.controller");

// Guest checkout, unauthenticated, GET uses guest_access_token, not a JWT.
router.post("/", guestOrderLimiter, resolveGuestTenant(), validate(v.createOrder), asyncHandler(ctrl.createOrder));

router.post("/discount-quote", discountQuoteLimiter, resolveGuestTenant(), validate(v.discountQuote), asyncHandler(ctrl.quoteDiscount));

// Must precede the guest "/:id" route, which would otherwise swallow it.
router.get("/stats", auth(), requirePermission("orders.view"), validate(v.listOrders), asyncHandler(ctrl.getOrderStats));

router.get("/:id", resolveGuestTenant(), validate(v.byIdParam), asyncHandler(ctrl.getOrder));

// ── Organisation members ("/:id/detail" avoids the guest "/:id") ──
router.get("/", auth(), requirePermission("orders.view"), pagination(), validate(v.listOrders), asyncHandler(ctrl.listOrders));
router.post("/manual", auth(), requirePermission("orders.create"), validate(v.createManualOrder), asyncHandler(ctrl.createManualOrder));
router.get("/:id/detail", auth(), requirePermission("orders.view"), validate(v.adminByIdParam), asyncHandler(ctrl.getOrderDetail));
router.get(
  "/:id/invoice-pdf",
  auth(),
  requirePermission("orders.view"),
  validate(v.adminByIdParam),
  asyncHandler(ctrl.downloadInvoicePdf),
);
router.post("/:id/send-email", auth(), requirePermission("orders.update"), validate(v.sendOrderEmail), asyncHandler(ctrl.sendOrderEmail));
router.post(
  "/:id/payment-link",
  auth(),
  requirePermission("payments.create"),
  validate(v.generatePaymentLink),
  asyncHandler(ctrl.generatePaymentLink),
);
router.post(
  "/:id/payment-link/send",
  auth(),
  requirePermission("payments.create"),
  validate(v.sendPaymentLinkEmail),
  asyncHandler(ctrl.sendPaymentLinkEmail),
);
router.patch(
  "/:id/status",
  auth(),
  requirePermission("orders.update"),
  validate(v.updateOrderStatus),
  asyncHandler(ctrl.updateOrderStatus),
);
router.post("/:id/payments", auth(), requirePermission("payments.create"), validate(v.recordPayment), asyncHandler(ctrl.recordPayment));
// Voiding hides money taken, so it needs the refund permission, not create.
router.post(
  "/:id/payments/:paymentId/void",
  auth(),
  requirePermission("payments.refund"),
  validate(v.voidPayment),
  asyncHandler(ctrl.voidPayment),
);
router.put(
  "/:id/customer-details",
  auth(),
  requirePermission("orders.update"),
  validate(v.updateOrderCustomerDetails),
  asyncHandler(ctrl.updateOrderCustomerDetails),
);
router.post("/:id/notes", auth(), requirePermission("orders.update"), validate(v.addOrderNote), asyncHandler(ctrl.addOrderNote));
// Line edits on an unpaid in-store order, each carries the order version.
router.post("/:id/items", auth(), requirePermission("orders.update"), validate(v.addOrderItem), asyncHandler(ctrl.addOrderItem));
router.patch(
  "/:id/items/:itemId/quantity",
  auth(),
  requirePermission("orders.update"),
  validate(v.updateOrderItemQuantity),
  asyncHandler(ctrl.updateOrderItemQuantity),
);
// Name and chips of a custom line; allowed after payment, no money moves.
router.patch(
  "/:id/items/:itemId/details",
  auth(),
  requirePermission("orders.update"),
  validate(v.updateCustomItemDetails),
  asyncHandler(ctrl.updateCustomItemDetails),
);
router.delete(
  "/:id/items/:itemId",
  auth(),
  requirePermission("orders.update"),
  validate(v.removeOrderItem),
  asyncHandler(ctrl.removeOrderItem),
);
router.patch(
  "/:id/items/:itemIndex/price",
  auth(),
  requirePermission("orders.update"),
  validate(v.updateOrderItemPrice),
  asyncHandler(ctrl.updateOrderItemPrice),
);
router.patch(
  "/:id/shipping-cost",
  auth(),
  requirePermission("orders.update"),
  validate(v.updateOrderShippingCost),
  asyncHandler(ctrl.updateOrderShippingCost),
);
router.patch(
  "/:id/items/:itemIndex/discount",
  auth(),
  requirePermission("orders.update"),
  validate(v.updateOrderItemDiscount),
  asyncHandler(ctrl.updateOrderItemDiscount),
);
router.patch(
  "/:id/reference-number",
  auth(),
  requirePermission("orders.update"),
  validate(v.updateOrderReferenceNumber),
  asyncHandler(ctrl.updateOrderReferenceNumber),
);

// ── Refunds: order-scoped, items and payments allocate per order ──
router.get("/:id/refundable", auth(), requirePermission("orders.view"), validate(rv.getRefundable), asyncHandler(refundCtrl.getRefundable));
router.get("/:id/refunds", auth(), requirePermission("orders.view"), validate(rv.listRefunds), asyncHandler(refundCtrl.listRefunds));
router.post("/:id/refunds", auth(), requirePermission("orders.refund"), validate(rv.createRefund), asyncHandler(refundCtrl.createRefund));

module.exports = router;
