// constants/access.constants.js

// Protected per-tenant roles; Admin is the owner (superadmin is User.role).
const SYSTEM_ROLE = Object.freeze({
  ADMIN: "Admin",
  STAFF: "Staff",
});

// Key that picks the Staff role when provisioning a dealer's users.
const STAFF_ROLE_KEY = "staff";

// Account roles that owned a tenant before memberships existed.
const OWNER_ACCOUNT_ROLES = Object.freeze(["admin", "superadmin"]);

// Role lives on the membership, so one person can hold a role per tenant.
const MEMBERSHIP_STATUS = Object.freeze({
  ACTIVE: "active",
  SUSPENDED: "suspended",
});

// "Last active" is stamped at most this often, so auth rarely writes.
const LAST_ACTIVE_THROTTLE_MS = 5 * 60 * 1000;

const INVITE_STATUS = Object.freeze({
  PENDING: "pending",
  ACCEPTED: "accepted",
  DECLINED: "declined",
  REVOKED: "revoked",
});

module.exports = {
  SYSTEM_ROLE,
  STAFF_ROLE_KEY,
  OWNER_ACCOUNT_ROLES,
  MEMBERSHIP_STATUS,
  LAST_ACTIVE_THROTTLE_MS,
  INVITE_STATUS,
};
