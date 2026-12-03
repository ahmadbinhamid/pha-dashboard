// middlewares/validate.js

const Joi = require("joi");
const { badRequest } = require("../utils/http/response");

module.exports = (schemas = {}, options = {}) => {
  const compiled = {
    body: schemas.body || null,
    params: schemas.params || null,
    query: schemas.query || null,
  };

  return (req, res, next) => {
    try {
      const toValidate = {};
      if (compiled.body) toValidate.body = req.body ?? {};
      if (compiled.params) toValidate.params = req.params ?? {};
      if (compiled.query) toValidate.query = req.query ?? {};

      const wrapper = Joi.object({
        body: compiled.body || Joi.any(),
        params: compiled.params || Joi.any(),
        query: compiled.query || Joi.any(),
      });

      const { value, error } = wrapper.validate(toValidate, {
        abortEarly: false,
        stripUnknown: true,
        ...options,
      });

      if (error) {
        return badRequest(res, error.details.map((d) => d.message).join("; "));
      }

      if (value.body) req.body = value.body;
      if (value.params) req.params = value.params;
      if (value.query) {
        // Express 5 req.query is getter-only; assigning silently drops Joi coercion
        Object.defineProperty(req, "query", {
          value: value.query,
          writable: true,
          enumerable: true,
          configurable: true,
        });
      }
      return next();
    } catch (err) {
      return next(err);
    }
  };
};
