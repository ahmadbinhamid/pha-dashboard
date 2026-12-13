// routes/attachment.routes.js

const router = require("express").Router();
const { UPLOAD_PERMISSIONS } = require("../constants/upload.constants");
const asyncHandler = require("../middlewares/asyncHandler");
const { auth, tenantMember, requirePermission } = require("../middlewares/auth");
const validate = require("../middlewares/validate");
const v = require("../validators/attachment.validation");
const pagination = require("../middlewares/pagination");
const { uploadMultiple } = require("../middlewares/upload");
const ctrl = require("../controllers/attachment.controller");

// Anyone who edits something with pictures; view-only roles can't.
const canEditFiles = requirePermission(...UPLOAD_PERMISSIONS);

router.use(auth());

router.post("/", canEditFiles, uploadMultiple, asyncHandler(ctrl.upload));
router.get("/", tenantMember, pagination(), asyncHandler(ctrl.list));
router.patch("/:id/alt", requirePermission("products.update"), validate(v.updateAlt), asyncHandler(ctrl.updateAlt));
router.delete("/:id", canEditFiles, validate(v.byIdParam), asyncHandler(ctrl.remove));

module.exports = router;
