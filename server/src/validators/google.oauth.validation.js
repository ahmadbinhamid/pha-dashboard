// validators/google.oauth.validation.js
// feedLabel/contentLanguage are optional: completeConnect defaults them.

const Joi = require("joi");

const completeConnect = {
  body: Joi.object({
    merchantId: Joi.string().trim().min(1).required(),
    targetCountry: Joi.string().trim().min(1).required(),
    feedLabel: Joi.string().trim().allow(null, ""),
    contentLanguage: Joi.string().trim().allow(null, ""),
  }),
};

module.exports = { completeConnect };
