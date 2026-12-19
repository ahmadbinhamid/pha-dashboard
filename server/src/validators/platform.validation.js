// validators/platform.validation.js

const Joi = require("joi");
const { objectId, optionalText } = require("./fields");
const { permissionList, sendInvitation } = require("./access.validation");
const { PERMISSION_GROUPS } = require("../config/permissions");
const { ROLE_TEMPLATES } = require("../config/roleTemplates");
const { MEMBERSHIP_STATUS, STAFF_ROLE_KEY } = require("../constants/access.constants");
const { TENANT_PROFILE_LIMITS: P } = require("../constants/tenant.constants");
const { MODULE_KIND, MODULE_KEY_PATTERN, MODULE_LIMITS } = require("../constants/module.constants");
const { ONBOARDING_STATUS, ONBOARDING_LIMITS } = require("../constants/onboarding.constants");
const { PLATFORM_SETTINGS_LIMITS: L } = require("../constants/platform-settings.constants");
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

const registryKey = Joi.string().trim().pattern(MODULE_KEY_PATTERN);
const keyList = Joi.array().items(registryKey).unique().max(100);

const listTenants = {
  query: Joi.object({
    ...paging,
    status: Joi.string().valid(...Object.values(TENANT_STATUS)).allow(""),
    module: registryKey.allow(""),
    integration: registryKey.allow(""),
    sort: Joi.string().valid("newest", "oldest", "name", "employees").default("newest"),
  }),
};

const updateTenant = {
  ...idParam,
  body: Joi.object({
    name: Joi.string().trim().min(2).max(P.NAME_MAX),
    company_name: Joi.string().trim().min(2).max(P.NAME_MAX),
    email: Joi.string().trim().lowercase().email().allow("", null),
    phone: optionalText(P.PHONE_MAX),
    abn: optionalText(20),
    primary_contact_name: optionalText(P.CONTACT_MAX),
    business_address: optionalText(P.ADDRESS_MAX),
    employee_count: Joi.number().integer().min(0).max(P.EMPLOYEES_MAX).allow(null),
    business_notes: optionalText(P.NOTES_MAX),
  }).min(1),
};

const updateTenantModules = {
  ...idParam,
  body: Joi.object({ modules: keyList, integrations: keyList, confirm_password: confirmPassword }).or(
    "modules",
    "integrations",
  ),
};

const impersonate = {
  ...idParam,
  body: Joi.object({ reason: Joi.string().trim().min(3).max(REASON_MAX).required(), confirm_password: confirmPassword }),
};

const listImpersonations = {
  query: Joi.object({
    page: paging.page,
    limit: paging.limit,
    tenant_id: objectId.allow(""),
    actor_id: objectId.allow(""),
    active: Joi.boolean().default(false),
  }),
};

// ── Dealer users and roles ──

const tenantMemberParam = { params: Joi.object({ id: objectId.required(), userId: objectId.required() }) };
const tenantInviteParam = { params: Joi.object({ id: objectId.required(), invitationId: objectId.required() }) };
const tenantRoleParam = { params: Joi.object({ id: objectId.required(), roleId: objectId.required() }) };

const inviteMember = { ...idParam, body: sendInvitation.body };

const updateMember = {
  ...tenantMemberParam,
  body: Joi.object({
    role_id: objectId,
    status: Joi.string().valid(...Object.values(MEMBERSHIP_STATUS)),
  }).min(1),
};

const roleName = Joi.string().trim().min(2).max(60);
const roleDescription = Joi.string().trim().max(200).allow("", null);

// A template key, or a custom name with its permissions; never both.
const createRole = {
  ...idParam,
  body: Joi.object({
    template: Joi.string().valid(...ROLE_TEMPLATES.map((t) => t.key)),
    name: roleName,
    description: roleDescription,
    permissions: permissionList,
  })
    .xor("template", "name")
    .with("name", "permissions"),
};

const updateRole = {
  ...tenantRoleParam,
  body: Joi.object({ name: roleName, description: roleDescription, permissions: permissionList }).min(1),
};

// ── Registry ──

const kindQuery = { query: Joi.object({ kind: Joi.string().valid(...Object.values(MODULE_KIND)).required() }) };
const moduleKeyParam = { params: Joi.object({ key: registryKey.required() }) };
const permissionGroups = Joi.array()
  .items(Joi.string().valid(...PERMISSION_GROUPS.map((g) => g.key)))
  .unique();

const createModule = {
  body: Joi.object({
    key: registryKey.required(),
    kind: Joi.string().valid(...Object.values(MODULE_KIND)).required(),
    name: Joi.string().trim().min(2).max(MODULE_LIMITS.NAME_MAX).required(),
    description: optionalText(MODULE_LIMITS.DESCRIPTION_MAX),
    permission_groups: permissionGroups.default([]),
    is_active: Joi.boolean().default(true),
    sort_order: Joi.number().integer().min(0).max(100_000).default(1000),
    confirm_password: confirmPassword,
  }),
};

const updateModule = {
  ...moduleKeyParam,
  body: Joi.object({
    name: Joi.string().trim().min(2).max(MODULE_LIMITS.NAME_MAX),
    description: optionalText(MODULE_LIMITS.DESCRIPTION_MAX),
    permission_groups: permissionGroups,
    is_active: Joi.boolean(),
    sort_order: Joi.number().integer().min(0).max(100_000),
    confirm_password: confirmPassword,
  }),
};

const moduleTenants = { ...moduleKeyParam, query: Joi.object({ page: paging.page, limit: paging.limit }) };

// ── Onboarding ──

const listOnboarding = {
  query: Joi.object({
    ...paging,
    status: Joi.string().valid(...Object.values(ONBOARDING_STATUS), "pending").allow(""),
  }),
};

const inviteOnboarding = {
  body: Joi.object({
    contact_name: Joi.string().trim().min(1).max(P.CONTACT_MAX).required(),
    email: Joi.string().trim().lowercase().email().required(),
  }),
};

const approveOnboarding = {
  ...idParam,
  body: Joi.object({
    modules: keyList.required(),
    integrations: keyList.required(),
    admin_notes: optionalText(P.NOTES_MAX),
  }),
};

const rejectOnboarding = {
  ...idParam,
  body: Joi.object({ reason: Joi.string().trim().min(3).max(ONBOARDING_LIMITS.REASON_MAX).required() }),
};

const extraUser = Joi.object({
  first_name: Joi.string().trim().min(1).max(60).required(),
  last_name: Joi.string().trim().min(1).max(60).required(),
  email: Joi.string().trim().lowercase().email().required(),
  role_key: Joi.string().valid(STAFF_ROLE_KEY, ...ROLE_TEMPLATES.map((t) => t.key)).default(STAFF_ROLE_KEY),
});

const createDealer = {
  ...idParam,
  body: Joi.object({
    modules: keyList,
    integrations: keyList,
    users: Joi.array().items(extraUser).max(ONBOARDING_LIMITS.EXTRA_USERS_MAX).default([]),
    confirm_password: confirmPassword,
  }),
};

// ── Settings ──

const range = ({ MIN, MAX }) => Joi.number().integer().min(MIN).max(MAX);

const updateSettings = {
  body: Joi.object({
    onboarding_link_days: range(L.ONBOARDING_LINK_DAYS),
    activation_link_hours: range(L.ACTIVATION_LINK_HOURS),
    impersonation_minutes: range(L.IMPERSONATION_MINUTES),
    notify_emails: Joi.array().items(Joi.string().trim().lowercase().email()).unique().max(L.NOTIFY_EMAILS_MAX),
    confirm_password: confirmPassword,
  }).min(2),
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
    ...paging,
    action: Joi.string().valid(...Object.values(PLATFORM_AUDIT_ACTION)).allow(""),
    tenant_id: objectId.allow(""),
    actor_id: objectId.allow(""),
    session_id: objectId.allow(""),
    from: Joi.date().iso().allow(""),
    to: Joi.date().iso().allow(""),
  }),
};

module.exports = {
  updateTenant,
  updateTenantModules,
  impersonate,
  listImpersonations,
  tenantMemberParam,
  tenantInviteParam,
  tenantRoleParam,
  inviteMember,
  updateMember,
  createRole,
  updateRole,
  kindQuery,
  moduleKeyParam,
  createModule,
  updateModule,
  moduleTenants,
  listOnboarding,
  inviteOnboarding,
  approveOnboarding,
  rejectOnboarding,
  createDealer,
  updateSettings,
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
