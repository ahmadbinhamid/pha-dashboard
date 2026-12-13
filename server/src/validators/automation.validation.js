// validators/automation.validation.js

const Joi = require("joi");
const { design } = require("./campaign-design.validation");
const { AUTOMATION_KIND, CHECKOUT_RECOVERY } = require("../constants/automation.constants");

const objectId = Joi.string().hex().length(24);
const kindParam = { params: Joi.object({ kind: Joi.string().valid(...Object.values(AUTOMATION_KIND)).required() }) };
const subject = Joi.string().trim().allow("").max(200);

module.exports = {
  kindParam,
  updateAutomation: {
    ...kindParam,
    // The allowed wait depends on the kind; the service checks it.
    body: Joi.object({ delay: Joi.number().integer().min(0), subject, preheader: subject, design: design.allow(null) }).min(1),
  },
  setEnabled: { ...kindParam, body: Joi.object({ enabled: Joi.boolean().required() }) },
  previewAutomation: {
    ...kindParam,
    body: Joi.object({ design: design.required(), subject: subject.default(""), preheader: subject.default("") }),
  },
  captureCheckout: {
    body: Joi.object({
      email: Joi.string().trim().lowercase().email().required(),
      first_name: Joi.string().trim().allow("").max(80),
      marketing_opt_in: Joi.boolean().required(),
      items: Joi.array()
        .items(Joi.object({ product: objectId.required(), quantity: Joi.number().integer().min(1).max(CHECKOUT_RECOVERY.MAX_QUANTITY).required() }))
        .max(CHECKOUT_RECOVERY.MAX_ITEMS * 2)
        .default([]),
    }),
  },
  recoveryToken: { params: Joi.object({ token: Joi.string().hex().length(48).required() }) },
};
