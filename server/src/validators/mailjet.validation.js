// validators/mailjet.validation.js

const Joi = require("joi");

// Mailjet keys are 32-character hex strings.
const mailjetKey = Joi.string().trim().pattern(/^[a-f0-9]{32}$/i).messages({
  "string.pattern.base": "{{#label}} should be the 32-character key from Mailjet's API keys page",
});

const connect = {
  body: Joi.object({
    api_key: mailjetKey.required().label("API key"),
    secret_key: mailjetKey.required().label("Secret key"),
  }),
};

const setSender = {
  body: Joi.object({
    email: Joi.string().trim().lowercase().email().required(),
    name: Joi.string().trim().max(100).allow("").default(""),
  }),
};

module.exports = { connect, setSender };
