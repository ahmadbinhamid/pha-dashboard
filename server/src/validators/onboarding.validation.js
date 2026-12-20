// validators/onboarding.validation.js
// Public onboarding form: drafts may be partial, a submission may not.

const Joi = require("joi");
const { optionalText } = require("./fields");
const { TENANT_PROFILE_LIMITS: P } = require("../constants/tenant.constants");
const { MODULE_KEY_PATTERN } = require("../constants/module.constants");

const tokenParam = { params: Joi.object({ token: Joi.string().trim().hex().length(64).required() }) };
const keyList = Joi.array().items(Joi.string().trim().pattern(MODULE_KEY_PATTERN)).unique().max(100);

const draftBusiness = Joi.object({
  business_name: optionalText(P.NAME_MAX),
  contact_name: optionalText(P.CONTACT_MAX),
  email: Joi.string().trim().lowercase().email().allow("", null),
  phone: optionalText(P.PHONE_MAX),
  address: optionalText(P.ADDRESS_MAX),
  employee_count: Joi.number().integer().min(0).max(P.EMPLOYEES_MAX).allow(null),
  notes: optionalText(P.NOTES_MAX),
});

const submittedBusiness = draftBusiness.keys({
  business_name: Joi.string().trim().min(2).max(P.NAME_MAX).required(),
  contact_name: Joi.string().trim().min(1).max(P.CONTACT_MAX).required(),
  email: Joi.string().trim().lowercase().email().required(),
  phone: Joi.string().trim().min(6).max(P.PHONE_MAX).required(),
  address: Joi.string().trim().min(5).max(P.ADDRESS_MAX).required(),
  employee_count: Joi.number().integer().min(1).max(P.EMPLOYEES_MAX).required(),
});

const saveDraft = {
  ...tokenParam,
  body: Joi.object({ business: draftBusiness, requested_modules: keyList, requested_integrations: keyList }).min(1),
};

const submit = {
  ...tokenParam,
  body: Joi.object({
    business: submittedBusiness.required(),
    requested_modules: keyList.min(1).required().messages({ "array.min": "Choose at least one module" }),
    requested_integrations: keyList.default([]),
  }),
};

module.exports = { tokenParam, saveDraft, submit };
