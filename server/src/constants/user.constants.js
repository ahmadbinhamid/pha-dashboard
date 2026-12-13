// constants/user.constants.js

const USER_ROLE = Object.freeze({
  USER: "user",
  ADMIN: "admin",
  SUPERADMIN: "superadmin",
});

const USER_STATUS = Object.freeze({
  INACTIVE: "inactive",
  ACTIVE: "active",
  // Created by a tenant admin; can't log in until the invite password is set.
  INVITED: "invited",
});

// New passwords only; sign-in still accepts older, shorter ones.
const PASSWORD_LENGTH = Object.freeze({ MIN: 8, MAX: 128 });

// Emailed sign-in codes: the guess limit is per account, not per IP.
const LOGIN_CODE = Object.freeze({
  MAX_ATTEMPTS: 10,
  WINDOW_MS: 15 * 60 * 1000,
  PENDING_TTL: "10m",
});

// Which sign-in a pending token belongs to; one can't be used in the other.
const LOGIN_PURPOSE = Object.freeze({
  ORG_SELECTION: "org_selection",
  DASHBOARD: "login_otp",
  PLATFORM: "platform_otp",
});

module.exports = { USER_ROLE, USER_STATUS, PASSWORD_LENGTH, LOGIN_CODE, LOGIN_PURPOSE };
