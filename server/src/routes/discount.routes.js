// routes/discount.routes.js
// Storefront discounts, managed by members.

const router = require("express").Router();
const asyncHandler = require("../middlewares/asyncHandler");
const { auth, requirePermission } = require("../middlewares/auth");
const validate = require("../middlewares/validate");
const v = require("../validators/discount.validation");
const pagination = require("../middlewares/pagination");
const ctrl = require("../controllers/discount.controller");
const oneTime = require("../controllers/one-time-discount.controller");

router.get("/", auth(), requirePermission("discounts.view"), asyncHandler(ctrl.listDiscounts));
router.post("/", auth(), requirePermission("discounts.create"), validate(v.createDiscount), asyncHandler(ctrl.createDiscount));
// Before /:id, which would otherwise swallow "one-time".
const ot = "/one-time";
router.get(ot, auth(), requirePermission("one_time_discounts.view"), pagination(), validate(v.listOneTime), asyncHandler(oneTime.list));
router.post(ot, auth(), requirePermission("one_time_discounts.create"), validate(v.generateOneTime), asyncHandler(oneTime.generate));
router.get(`${ot}/:id`, auth(), requirePermission("one_time_discounts.view"), validate(v.byIdParam), asyncHandler(oneTime.getDetail));
router.post(`${ot}/:id/email`, auth(), requirePermission("one_time_discounts.send"), validate(v.emailOneTime), asyncHandler(oneTime.sendEmail));
router.post(`${ot}/:id/disable`, auth(), requirePermission("one_time_discounts.update"), validate(v.byIdParam), asyncHandler(oneTime.disable));

router.get("/:id", auth(), requirePermission("discounts.view"), validate(v.byIdParam), asyncHandler(ctrl.getDiscount));
router.patch("/:id", auth(), requirePermission("discounts.update"), validate(v.updateDiscount), asyncHandler(ctrl.updateDiscount));
router.delete("/:id", auth(), requirePermission("discounts.delete"), validate(v.byIdParam), asyncHandler(ctrl.deleteDiscount));

module.exports = router;
