// validators/auth.validation.js

const Joi = require("joi");
const { USER_STATUS, PASSWORD_LENGTH } = require("../constants/user.constants");

const newPassword = Joi.string().min(PASSWORD_LENGTH.MIN).max(PASSWORD_LENGTH.MAX);
const pendingToken = Joi.string().max(2000).required();

const login = {
  body: Joi.object({
    email: Joi.string().trim().lowercase().email().required(),
    password: Joi.string().min(1).max(PASSWORD_LENGTH.MAX).required(),
  }),
};

// Completes login for a multi-organization account.
const selectOrganization = {
  body: Joi.object({
    pending_token: pendingToken,
    tenant_id: Joi.string().hex().length(24).required(),
  }),
};

const changePassword = {
  body: Joi.object({
    current_password: Joi.string().min(1).max(PASSWORD_LENGTH.MAX).required(),
    new_password: newPassword.disallow(Joi.ref("current_password")).required(),
  }),
};

// Self-signup creates a new tenant; its slug is derived from company_name.
const registerTenant = {
  body: Joi.object({
    company_name: Joi.string().trim().min(2).max(100).required(),
    first_name: Joi.string().trim().min(1).max(50).required(),
    last_name: Joi.string().trim().min(1).max(50).required(),
    email: Joi.string().trim().lowercase().email().required(),
    password: newPassword.required(),
  }),
};

const verifyOTP = {
  body: Joi.object({
    pending_token: pendingToken,
    otp: Joi.string()
      .length(6)
      .pattern(/^\d{6}$/)
      .required(),
  }),
};

const resendOTP = { body: Joi.object({ pending_token: pendingToken }) };

const verifyAccount = {
  body: Joi.object({
    email: Joi.string().trim().lowercase().email().required(),
    status: Joi.string().valid(...Object.values(USER_STATUS)).required(),
  }),
};

const forgotPassword = {
  body: Joi.object({
    email: Joi.string().trim().lowercase().email().required(),
  }),
};

const resetPassword = {
  body: Joi.object({
    token: Joi.string()
      .length(64)
      .pattern(/^[a-f0-9]{64}$/)
      .required(),
    new_password: newPassword.required(),
  }),
};

module.exports = {
  login,
  selectOrganization,
  changePassword,
  registerTenant,
  verifyOTP,
  verifyAccount,
  forgotPassword,
  resetPassword,
  resendOTP,
};
