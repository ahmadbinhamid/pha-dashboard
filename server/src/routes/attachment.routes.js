// routes/attachment.routes.js

const router = require("express").Router();
const asyncHandler = require("../middlewares/asyncHandler");
const { auth, tenantMember, requirePermission } = require("../middlewares/auth");
const validate = require("../middlewares/validate");
const v = require("../validators/attachment.validation");
const pagination = require("../middlewares/pagination");
const { uploadMultiple } = require("../middlewares/upload");
const ctrl = require("../controllers/attachment.controller");

router.use(auth());

router.post("/", tenantMember, uploadMultiple, asyncHandler(ctrl.upload));
router.get("/", tenantMember, pagination(), asyncHandler(ctrl.list));
router.patch("/:id/alt", requirePermission("products.update"), validate(v.updateAlt), asyncHandler(ctrl.updateAlt));
router.delete("/:id", tenantMember, asyncHandler(ctrl.remove));

module.exports = router;
