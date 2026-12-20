// routes/dashboard.routes.js

const router = require("express").Router();
const asyncHandler = require("../middlewares/asyncHandler");
const { auth, requirePermission } = require("../middlewares/auth");
const { requireWidget } = require("../middlewares/dashboardWidgets");
const validate = require("../middlewares/validate");
const v = require("../validators/dashboard.validation");
const ctrl = require("../controllers/dashboard.controller");
const { DASHBOARD_WIDGET: WIDGET } = require("../constants/dashboard.constants");
const { INSIGHT_WIDGETS } = require("../services/dashboard-insights.service");

const statWidgets = [WIDGET.INVENTORY_VALUE, WIDGET.LOW_STOCK, WIDGET.PENDING_ORDERS, WIDGET.SYNC_STABILITY];

router.get("/stats", auth(), requireWidget(...statWidgets), asyncHandler(ctrl.getStats));
router.get("/channels", auth(), requireWidget(WIDGET.CHANNELS), asyncHandler(ctrl.getChannels));
router.get("/order-volume", auth(), requireWidget(WIDGET.ORDER_VOLUME, WIDGET.REVENUE), validate(v.getOrderVolume), asyncHandler(ctrl.getOrderVolume));
router.get("/activity", auth(), requireWidget(WIDGET.ACTIVITY), validate(v.getActivity), asyncHandler(ctrl.getActivity));
router.get("/critical-stock", auth(), requireWidget(WIDGET.CRITICAL_STOCK), validate(v.getCriticalStock), asyncHandler(ctrl.getCriticalStock));
router.get("/insights", auth(), requireWidget(...INSIGHT_WIDGETS), validate(v.getInsights), asyncHandler(ctrl.getInsights));
router.get("/layout", auth(), requirePermission("dashboard.view"), asyncHandler(ctrl.getLayout));
router.put("/layout", auth(), requirePermission("dashboard.view"), validate(v.saveLayout), asyncHandler(ctrl.saveLayout));
router.delete("/layout", auth(), requirePermission("dashboard.view"), asyncHandler(ctrl.resetLayout));
router.get("/activity-log", auth(), requirePermission("activity.view"), validate(v.listActivityLog), asyncHandler(ctrl.listActivityLog));
router.get(
  "/activity-log/analytics",
  auth(),
  requirePermission("activity.view"),
  validate(v.getActivityAnalytics),
  asyncHandler(ctrl.getActivityAnalytics),
);

module.exports = router;
