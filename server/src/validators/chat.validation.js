// validators/chat.validation.js

const Joi = require("joi");
const {
  CONVERSATION_STATUS,
  CHAT_TOPIC,
  AVAILABILITY_MODE,
  CHAT_LIMITS,
} = require("../constants/chat.constants");
const { STATUS_FILTER } = require("../services/chat/chat-inbox.service");

const objectId = Joi.string().hex().length(24);
const byIdParam = { params: Joi.object({ id: objectId.required() }) };
const body = Joi.string().trim().max(CHAT_LIMITS.MESSAGE_MAX);
const hhmm = Joi.string().pattern(/^([01]\d|2[0-3]):[0-5]\d$/).messages({ "string.pattern.base": "Use 24-hour HH:MM" });

const isTimezone = (v, h) => {
  try {
    new Intl.DateTimeFormat("en-AU", { timeZone: v });
    return v;
  } catch {
    return h.error("any.invalid");
  }
};

module.exports = {
  byIdParam,
  startConversation: { body: Joi.object({ page_url: Joi.string().trim().allow("").max(500) }) },
  visitorMessage: {
    body: Joi.object({
      body: body.allow(""),
      topic: Joi.string().valid(...Object.values(CHAT_TOPIC)),
    }).or("body", "topic"),
  },
  visitorContact: {
    body: Joi.object({
      name: Joi.string().trim().allow("").max(100),
      email: Joi.string().trim().lowercase().allow("").email(),
      phone: Joi.string().trim().allow("").max(30),
    }),
  },
  listConversations: {
    query: Joi.object({
      status: Joi.string().valid(...Object.values(CONVERSATION_STATUS), ...Object.values(STATUS_FILTER)),
      assigned: Joi.string().valid("me", "unassigned"),
      search: Joi.string().trim().allow("").max(100),
      page: Joi.number().integer().min(1),
      limit: Joi.number().integer().min(1).max(100),
    }),
  },
  // Text, shared stock, or both; the service writes a line for links alone.
  staffMessage: {
    ...byIdParam,
    body: Joi.object({
      body: body.allow(""),
      product_ids: Joi.array().items(objectId).unique().max(CHAT_LIMITS.LINKS_MAX),
    }).or("body", "product_ids"),
  },
  stockSearch: { query: Joi.object({ search: Joi.string().trim().allow("").max(CHAT_LIMITS.SEARCH_MAX) }) },
  updateConversation: {
    ...byIdParam,
    body: Joi.object({
      status: Joi.string().valid(CONVERSATION_STATUS.OPEN, CONVERSATION_STATUS.PENDING, CONVERSATION_STATUS.CLOSED),
      assigned_to: objectId.allow(null),
    }).min(1),
  },
  updateSettings: {
    body: Joi.object({
      enabled: Joi.boolean(),
      bot_name: Joi.string().trim().min(1).max(60),
      greeting: Joi.string().trim().min(1).max(300),
      offline_message: Joi.string().trim().min(1).max(300),
      availability_mode: Joi.string().valid(...Object.values(AVAILABILITY_MODE)),
      timezone: Joi.string().trim().custom(isTimezone).messages({ "any.invalid": "Unknown time zone" }),
      hours: Joi.array()
        .items(Joi.object({ day: Joi.number().integer().min(0).max(6).required(), open: hhmm.required(), close: hhmm.required() }))
        .max(21),
      email_offline_replies: Joi.boolean(),
    }).min(1),
  },
};
