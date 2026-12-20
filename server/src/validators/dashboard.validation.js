// validators/dashboard.validation.js

const Joi = require("joi");
const { DASHBOARD_WIDGET, WIDGET_SIZE } = require("../constants/dashboard.constants");

const widgetKey = Joi.string().valid(...Object.values(DASHBOARD_WIDGET));

const getOrderVolume = {
  query: Joi.object({
    days: Joi.number().integer().min(1).max(90).default(7),
    // to >= from: an inverted range would yield an empty bucket series.
    from: Joi.date().iso(),
    to: Joi.date().iso().min(Joi.ref("from")),
  }).and("from", "to"),
};

const getActivity = {
  query: Joi.object({
    limit: Joi.number().integer().min(1).max(50).default(10),
  }),
};

const getCriticalStock = {
  query: Joi.object({
    limit: Joi.number().integer().min(1).max(50).default(10),
  }),
};

const listActivityLog = {
  query: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20),
    type: Joi.string().valid("", "order", "stock").default(""),
    from: Joi.date().iso(),
    to: Joi.date().iso(),
    search: Joi.string().trim().max(200).allow(""),
  }),
};

const getActivityAnalytics = {
  query: Joi.object({
    from: Joi.date().iso(),
    to: Joi.date().iso(),
  }),
};

const getInsights = {
  query: Joi.object({
    days: Joi.number().integer().min(1).max(90).default(7),
    from: Joi.date().iso(),
    to: Joi.date().iso().min(Joi.ref("from")),
    // Only what's on screen, so hidden widgets cost nothing.
    widgets: Joi.string().max(500),
  }).and("from", "to"),
};

const saveLayout = {
  body: Joi.object({
    widgets: Joi.array()
      .items(Joi.object({ key: widgetKey.required(), size: Joi.string().valid(...Object.values(WIDGET_SIZE)).required() }))
      .unique("key")
      .required(),
    hidden: Joi.array().items(widgetKey).unique().default([]),
  }),
};

module.exports = {
  getInsights,
  saveLayout,
  getOrderVolume,
  getActivity,
  getCriticalStock,
  listActivityLog,
  getActivityAnalytics,
};
