// validators/oauth-connect.validation.js
// POST /<platform>/oauth/finish: what the marketplace sent back.

const Joi = require("joi");

const finishConnect = {
  body: Joi.object({
    code: Joi.string().trim().max(4096).required(),
    state: Joi.string().trim().max(4096).required(),
  }),
};

module.exports = { finishConnect };
