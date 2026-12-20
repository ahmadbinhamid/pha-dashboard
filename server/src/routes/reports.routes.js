// routes/reports.routes.js

const router = require("express").Router();
const asyncHandler = require("../middlewares/asyncHandler");
const { auth, requirePermission } = require("../middlewares/auth");
const validate = require("../middlewares/validate");
const v = require("../validators/reports.validation");
const ctrl = require("../controllers/reports.controller");
const scheduleCtrl = require("../controllers/report-schedule.controller");

router.get("/summary", auth(), requirePermission("reports.view"), validate(v.getSummary), asyncHandler(ctrl.getSummary));
router.get("/revenue-by-channel", auth(), requirePermission("reports.view"), validate(v.getRevenueByChannel), asyncHandler(ctrl.getRevenueByChannel));
router.get("/top-categories", auth(), requirePermission("reports.view"), validate(v.getTopCategories), asyncHandler(ctrl.getTopCategories));
router.get("/sales-performance", auth(), requirePermission("reports.view"), validate(v.getSalesPerformance), asyncHandler(ctrl.getSalesPerformance));
router.get("/inventory-turnover", auth(), requirePermission("reports.view"), validate(v.getInventoryTurnover), asyncHandler(ctrl.getInventoryTurnover));
router.get("/detail/:report", auth(), requirePermission("reports.view"), validate(v.getReport), asyncHandler(ctrl.getReport));
router.get("/export", auth(), requirePermission("reports.export"), validate(v.exportReports), asyncHandler(ctrl.exportReports));

router.get("/schedules", auth(), requirePermission("reports.schedule"), asyncHandler(scheduleCtrl.list));
router.post("/schedules", auth(), requirePermission("reports.schedule"), validate(v.createSchedule), asyncHandler(scheduleCtrl.create));
router.patch("/schedules/:id", auth(), requirePermission("reports.schedule"), validate(v.updateSchedule), asyncHandler(scheduleCtrl.update));
router.delete("/schedules/:id", auth(), requirePermission("reports.schedule"), validate(v.scheduleId), asyncHandler(scheduleCtrl.remove));
router.post("/schedules/:id/send", auth(), requirePermission("reports.schedule"), validate(v.scheduleId), asyncHandler(scheduleCtrl.sendNow));

module.exports = router;
