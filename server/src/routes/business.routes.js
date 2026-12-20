// routes/business.routes.js

const router = require("express").Router();
const asyncHandler = require("../middlewares/asyncHandler");
const { auth, requirePermission } = require("../middlewares/auth");
const validate = require("../middlewares/validate");
const pagination = require("../middlewares/pagination");
const v = require("../validators/business.validation");
const ctrl = require("../controllers/business.controller");

// Businesses only exist to group customers, so customer access governs them.
router.use(auth());

router.get("/", requirePermission("businesses.view"), pagination(), validate(v.listBusinesses), asyncHandler(ctrl.getBusinesses));
// Names only, for pickers; before "/:id", which would match "options".
router.get("/options", requirePermission("businesses.view", "customers.view", "campaigns.view"), asyncHandler(ctrl.getBusinessOptions));
router.get("/:id", requirePermission("businesses.view"), validate(v.byIdParam), asyncHandler(ctrl.getBusiness));
router.post("/", requirePermission("businesses.create"), validate(v.createBusiness), asyncHandler(ctrl.createBusiness));
router.put("/:id", requirePermission("businesses.update"), validate({ ...v.byIdParam, ...v.updateBusiness }), asyncHandler(ctrl.updateBusiness));
router.delete("/:id", requirePermission("businesses.delete"), validate(v.byIdParam), asyncHandler(ctrl.deleteBusiness));

module.exports = router;
