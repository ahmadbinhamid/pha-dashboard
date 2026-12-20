// services/tenant-provision.service.js
// Creates a fully configured dealer, or nothing at all.

const Tenant = require("../models/Tenant");
const Location = require("../models/Location");
const Role = require("../models/Role");
const Membership = require("../models/Membership");
const Invitation = require("../models/Invitation");
const User = require("../models/User");
const { createTenantRecord } = require("./tenant.service");
const { seedSystemRoles, seedRoleTemplates } = require("./role.service");
const { seedMainWarehouse } = require("./warehouse-seed.service");
const inviteService = require("./invite.service");
const { logger } = require("../loaders/logging");
const { ALL_PERMISSIONS } = require("../config/permissions");
const { ROLE_TEMPLATES } = require("../config/roleTemplates");
const { SYSTEM_ROLE, STAFF_ROLE_KEY } = require("../constants/access.constants");
const { USER_STATUS } = require("../constants/user.constants");
const { httpError } = require("../utils/http/httpError");

// Role keys a provisioned user may get; Admin is reserved for the owner.
const ROLE_NAME_BY_KEY = Object.freeze({
  [STAFF_ROLE_KEY]: SYSTEM_ROLE.STAFF,
  ...Object.fromEntries(ROLE_TEMPLATES.map((t) => [t.key, t.name])),
});

const splitName = (name) => {
  const [first, ...rest] = String(name || "").trim().split(/\s+/);
  return { firstName: first || "Admin", lastName: rest.join(" ") || "-" };
};

function assertDistinctEmails(emails) {
  const seen = new Set();
  for (const email of emails.map((e) => String(e).trim().toLowerCase())) {
    if (seen.has(email)) throw httpError(`${email} is listed more than once`, 422);
    seen.add(email);
  }
}

/** Everything a provisioning run may have created for this tenant id. */
async function rollbackTenant(tenantId) {
  try {
    await Promise.all([
      Invitation.collection.deleteMany({ tenant_id: tenantId }),
      Membership.collection.deleteMany({ tenant_id: tenantId }),
      Role.collection.deleteMany({ tenant_id: tenantId }),
      Location.collection.deleteMany({ tenant_id: tenantId }),
      // Pending accounts made here belong to this tenant only.
      User.collection.deleteMany({ tenant_id: tenantId, status: USER_STATUS.INVITED }),
    ]);
    await Tenant.collection.deleteOne({ _id: tenantId });
  } catch (err) {
    logger.error(`[tenant-provision] rollback of ${tenantId} failed: ${err.message}`);
  }
}

async function inviteExtraUsers(tenantId, users, { invitedBy, expiryHours }) {
  if (!users.length) return [];
  const names = [...new Set(users.map((u) => ROLE_NAME_BY_KEY[u.role_key] ?? SYSTEM_ROLE.STAFF))];
  const roles = await Role.find({ tenant_id: tenantId, name: { $in: names } }).lean();
  const roleByName = new Map(roles.map((r) => [r.name, r]));

  const results = [];
  // Sequential: each invite reads the memberships the previous one wrote.
  for (const u of users) {
    const role = roleByName.get(ROLE_NAME_BY_KEY[u.role_key] ?? SYSTEM_ROLE.STAFF);
    const result = await inviteService.inviteUser({
      tenantId,
      firstName: u.first_name,
      lastName: u.last_name,
      email: u.email,
      roleId: role._id,
      invitedBy,
      held: ALL_PERMISSIONS,
      expiryHours,
    });
    results.push({ ...result, firstName: u.first_name, roleName: role.name });
  }
  return results;
}

/** Tenant, roles, owner and team in one go; any failure undoes all of it. */
async function provisionDealer({ profile, modules, integrations, onboardingApplicationId, admin, users = [], invitedBy, expiryHours }) {
  assertDistinctEmails([admin.email, ...users.map((u) => u.email)]);

  const tenant = await createTenantRecord({
    ...profile,
    modules,
    integrations,
    onboarding_application_id: onboardingApplicationId,
  });

  try {
    await seedSystemRoles(tenant._id);
    await seedRoleTemplates(tenant._id);
    await seedMainWarehouse(tenant._id);
    const { firstName, lastName } = splitName(admin.name);
    const owner = await inviteService.inviteDealerAdmin({
      tenantId: tenant._id,
      firstName,
      lastName,
      email: admin.email,
      invitedBy,
      expiryHours,
    });
    const team = await inviteExtraUsers(tenant._id, users, { invitedBy, expiryHours });
    return { tenant: tenant.toObject(), owner: { ...owner, firstName }, team };
  } catch (err) {
    await rollbackTenant(tenant._id);
    throw err;
  }
}

module.exports = { provisionDealer, rollbackTenant };
