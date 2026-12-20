// validators/reports.validation.js

const Joi = require("joi");
const { REPORT, REPORT_FORMAT, REPORT_RECIPIENTS_MAX, REPORT_SCHEDULE_NAME_MAX } = require("../constants/report.constants");
const { DIGEST_FREQUENCY, DIGEST_MONTH_DAY_MAX } = require("../constants/inventory.constants");

const reportKey = Joi.string().valid(...Object.values(REPORT));
const formatKey = Joi.string().valid(...Object.values(REPORT_FORMAT));
const objectId = Joi.string().hex().length(24);

// Shared by every Reports endpoint: either `days` or a `from`/`to` pair.
const dateRangeQuery = {
  days: Joi.number().integer().min(1).max(90).default(30),
  from: Joi.date().iso(),
  to: Joi.date().iso().min(Joi.ref("from")),
};

const getSummary = {
  query: Joi.object(dateRangeQuery).and("from", "to"),
};

const getRevenueByChannel = {
  query: Joi.object(dateRangeQuery).and("from", "to"),
};

const getTopCategories = {
  query: Joi.object({
    ...dateRangeQuery,
    limit: Joi.number().integer().min(1).max(20).default(6),
  }).and("from", "to"),
};

const getSalesPerformance = {
  query: Joi.object(dateRangeQuery).and("from", "to"),
};

// Takes from/to too, so the turnover card follows the page's date range.
const getInventoryTurnover = {
  query: Joi.object(dateRangeQuery).and("from", "to"),
};

const getReport = {
  params: Joi.object({ report: reportKey.required() }),
  query: Joi.object(dateRangeQuery).and("from", "to"),
};

// "a,b" in a link becomes a list, each entry checked.
const splitCsv = Joi.extend((joi) => ({
  type: "csv",
  base: joi.array(),
  coerce: { from: "string", method: (value) => ({ value: value.split(",").filter(Boolean) }) },
}));

const exportReports = {
  query: Joi.object({
    ...dateRangeQuery,
    reports: splitCsv.csv().items(reportKey).unique().min(1).required(),
    format: formatKey.default(REPORT_FORMAT.PDF),
  }).and("from", "to"),
};

const scheduleFields = {
  name: Joi.string().trim().min(1).max(REPORT_SCHEDULE_NAME_MAX),
  reports: Joi.array().items(reportKey).unique().min(1),
  formats: Joi.array().items(formatKey).unique().min(1),
  recipients: Joi.array().items(Joi.string().trim().lowercase().email()).unique().min(1).max(REPORT_RECIPIENTS_MAX),
  frequency: Joi.string().valid(...Object.values(DIGEST_FREQUENCY)),
  weekday: Joi.number().integer().min(0).max(6),
  month_day: Joi.number().integer().min(1).max(DIGEST_MONTH_DAY_MAX),
  send_time: Joi.string().pattern(/^([01]\d|2[0-3]):[0-5]\d$/).messages({ "string.pattern.base": "Send time must be HH:MM" }),
  is_active: Joi.boolean(),
};

const createSchedule = {
  body: Joi.object(scheduleFields).fork(["name", "reports", "recipients", "frequency", "send_time"], (f) => f.required()),
};

const scheduleId = { params: Joi.object({ id: objectId.required() }) };

const updateSchedule = { ...scheduleId, body: Joi.object(scheduleFields).min(1) };

module.exports = {
  getReport,
  exportReports,
  createSchedule,
  updateSchedule,
  scheduleId,
  getSummary,
  getRevenueByChannel,
  getTopCategories,
  getSalesPerformance,
  getInventoryTurnover,
};
