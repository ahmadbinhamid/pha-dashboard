// validators/platform.validation.js

const Joi = require("joi");
const { objectId } = require("./fields");
const { TENANT_STATUS } = require("../constants/tenant.constants");
const { USER_ROLE } = require("../constants/user.constants");
const {
  PLATFORM_AUDIT_ACTION,
  PLATFORM_TENANT_DATA,
  PLATFORM_PAGE_SIZE,
  PLATFORM_PAGE_SIZE_MAX,
} = require("../constants/platform.constants");

const REASON_MAX = 500;
// Stronger than tenant signup: these owners get a fresh store's keys.
const password = Joi.string().min(10).max(128);
const confirmPassword = Joi.string().max(128).required();

const paging = {
  page: Joi.number().integer().min(1).max(10_000).default(1),
  limit: Joi.number().integer().min(1).max(PLATFORM_PAGE_SIZE_MAX).default(PLATFORM_PAGE_SIZE),
  search: Joi.string().trim().max(100).allow(""),
};

const idParam = { params: Joi.object({ id: objectId.required() }) };

const login = {
  body: Joi.object({
    email: Joi.string().trim().lowercase().email().required(),
    password: Joi.string().min(6).max(128).required(),
  }),
};

const pendingToken = Joi.string().max(2000).required();

const verifyOtp = {
  body: Joi.object({
    pending_token: pendingToken,
    otp: Joi.string().pattern(/^\d{6}$/).required(),
  }),
};

const resendOtp = { body: Joi.object({ pending_token: pendingToken }) };

const listTenants = {
  query: Joi.object({ ...paging, status: Joi.string().valid(...Object.values(TENANT_STATUS)).allow("") }),
};

const createTenant = {
  body: Joi.object({
    company_name: Joi.string().trim().min(2).max(100).required(),
    first_name: Joi.string().trim().min(1).max(50).required(),
    last_name: Joi.string().trim().min(1).max(50).required(),
    email: Joi.string().trim().lowercase().email().required(),
    password: password.required(),
    confirm_password: confirmPassword,
  }),
};

const changeStatus = {
  ...idParam,
  body: Joi.object({
    reason: Joi.string().trim().max(REASON_MAX).allow("", null),
    confirm_password: confirmPassword,
  }),
};

// Suspend and archive must say why; it shows on the tenant and the audit log.
const changeStatusWithReason = {
  ...idParam,
  body: Joi.object({
    reason: Joi.string().trim().min(3).max(REASON_MAX).required(),
    confirm_password: confirmPassword,
  }),
};

const purgeTenant = {
  ...idParam,
  body: Joi.object({
    confirm_code: Joi.string().trim().max(20).required(),
    confirm_password: confirmPassword,
  }),
};

const tenantData = {
  params: Joi.object({ id: objectId.required(), kind: Joi.string().valid(...Object.values(PLATFORM_TENANT_DATA)).required() }),
  query: Joi.object(paging),
};

const listUsers = {
  query: Joi.object({
    ...paging,
    role: Joi.string().valid(...Object.values(USER_ROLE)).allow(""),
    tenant_id: objectId.allow(""),
  }),
};

const lockUser = {
  ...idParam,
  body: Joi.object({
    reason: Joi.string().trim().min(3).max(REASON_MAX).required(),
    confirm_password: confirmPassword,
  }),
};

const confirmOnly = { ...idParam, body: Joi.object({ confirm_password: confirmPassword }) };

const listAudit = {
  query: Joi.object({
    page: paging.page,
    limit: paging.limit,
    action: Joi.string().valid(...Object.values(PLATFORM_AUDIT_ACTION)).allow(""),
    tenant_id: objectId.allow(""),
  }),
};

module.exports = {
  idParam,
  login,
  verifyOtp,
  resendOtp,
  listTenants,
  createTenant,
  changeStatus,
  changeStatusWithReason,
  purgeTenant,
  tenantData,
  listUsers,
  lockUser,
  confirmOnly,
  listAudit,
};
