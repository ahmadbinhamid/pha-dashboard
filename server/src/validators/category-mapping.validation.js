// validators/category-mapping.validation.js

const Joi = require("joi");

const objectId = Joi.string().hex().length(24);

const mappingParams = {
  params: Joi.object({
    categoryId: objectId.required(),
    platform: Joi.string().trim().required(),
  }),
};

// eBay and Google category ids are both numeric.
const upsertMapping = {
  ...mappingParams,
  body: Joi.object({
    external_category_id: Joi.string().trim().pattern(/^\d+$/).required().messages({
      "string.pattern.base": "Category id must be numeric",
    }),
    external_category_name: Joi.string().trim().allow("", null).default(null),
  }),
};

// Bulk save from the settings page; null id clears that mapping.
const saveMappings = {
  body: Joi.object({
    changes: Joi.array()
      .items(
        Joi.object({
          product_category_id: objectId.required(),
          platform: Joi.string().trim().required(),
          external_category_id: Joi.string().trim().pattern(/^\d+$/).allow(null).required().messages({
            "string.pattern.base": "Category id must be numeric",
          }),
          external_category_name: Joi.string().trim().allow("", null).default(null),
        }),
      )
      .max(1000)
      .required(),
  }),
};

const productParams = {
  params: Joi.object({ productId: objectId.required() }),
};

module.exports = { mappingParams, upsertMapping, saveMappings, productParams };
