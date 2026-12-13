// validators/attachment.validation.js

const Joi = require("joi");
const { objectId } = require("./fields");
const { IMAGE_ALT_MAX_LENGTH } = require("../constants/image.constants");

const byIdParam = { params: Joi.object({ id: objectId.required() }) };

const updateAlt = {
  ...byIdParam,
  body: Joi.object({
    alt: Joi.string().trim().allow("").max(IMAGE_ALT_MAX_LENGTH).required(),
  }),
};

module.exports = { byIdParam, updateAlt };
