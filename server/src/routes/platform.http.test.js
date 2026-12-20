// routes/platform.http.test.js
// Console sign-in, token separation, suspension and locks via the app. Mongo.

const test = require("node:test");
const { before, after, mock } = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const mongoose = require("mongoose");
const config = require("../config");
const app = require("../app");
const { trackFixtureTenant } = require("../testUtils/fixtureTenants");
const emailService = require("../services/email/email.service");
const { registerTenantWithAdmin, clearTenantStatusCache } = require("../services/tenant.service");
const { createUser } = require("../services/user.service");
const { signJwt } = require("../utils/auth/jwt");
const Tenant = require("../models/Tenant");
const User = require("../models/User");
const PlatformAuditLog = require("../models/PlatformAuditLog");
const { TENANT_STATUS, TENANT_ERROR_CODE } = require("../constants/tenant.constants");
const { USER_ROLE, USER_STATUS } = require("../constants/user.constants");
const { PLATFORM_AUDIENCE, PLATFORM_AUDIT_ACTION } = require("../constants/platform.constants");

const PASSWORD = "Correct-Horse-42";
const run = crypto.randomUUID().slice(0, 8);
let server;
let base;
let lastOtp = null;
let shop;
let owner;
let admin;

before(async () => {
  await mongoose.connect(config.mongoUri);
  server = app.listen(0, "127.0.0.1");
  await new Promise((r) => server.once("listening", r));
  base = `http://127.0.0.1:${server.address().port}/api/v1`;
  mock.method(emailService, "sendOTP", async ({ otp }) => {
    lastOtp = otp;
  });

  ({ tenant: shop, user: owner } = await registerTenantWithAdmin({
    company_name: `Platform Test ${run}`,
    first_name: "Owner",
    last_name: "One",
    email: `owner-${run}@example.com`,
    password: PASSWORD,
  }));
  trackFixtureTenant(shop);
  const { tenant: home } = await registerTenantWithAdmin({
    company_name: `Platform Home ${run}`,
    first_name: "Home",
    last_name: "Owner",
    email: `home-${run}@example.com`,
    password: PASSWORD,
  });
  trackFixtureTenant(home);
  admin = await createUser({
    tenant_id: home._id,
    first_name: "Super",
    last_name: "Admin",
    email: `super-${run}@example.com`,
    password: PASSWORD,
    role: USER_ROLE.SUPERADMIN,
    status: USER_STATUS.ACTIVE,
    verified_at: new Date(),
  });
});

after(async () => {
  mock.restoreAll();
  await PlatformAuditLog.collection.deleteMany({ actor_email: { $regex: run } });
  await new Promise((r) => server.close(r));
  await mongoose.disconnect();
});

async function call(path, { method = "GET", token, body } = {}) {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, body: await res.json() };
}

const tenantToken = (user) => signJwt({ sub: String(user._id), role: user.role });

async function consoleLogin() {
  const step1 = await call("/platform/auth/login", { method: "POST", body: { email: admin.email, password: PASSWORD } });
  assert.equal(step1.status, 200, step1.body.message);
  const step2 = await call("/platform/auth/verify-otp", {
    method: "POST",
    body: { pending_token: step1.body.data.pending_token, otp: lastOtp },
  });
  assert.equal(step2.status, 200, step2.body.message);
  return step2.body.token;
}

test("console sign-in needs the emailed code; the pending token opens nothing", async () => {
  const wrong = await call("/platform/auth/login", { method: "POST", body: { email: admin.email, password: "nope-nope-1" } });
  assert.equal(wrong.status, 401);

  const step1 = await call("/platform/auth/login", { method: "POST", body: { email: admin.email, password: PASSWORD } });
  assert.equal(step1.status, 200);
  const pending = step1.body.data.pending_token;
  assert.equal((await call("/platform/auth/me", { token: pending })).status, 401);
  assert.equal((await call("/members/me/access", { token: pending })).status, 401);

  const badCode = String((Number(lastOtp) + 1) % 1_000_000).padStart(6, "0");
  const bad = await call("/platform/auth/verify-otp", { method: "POST", body: { pending_token: pending, otp: badCode } });
  assert.equal(bad.status, 401);

  const ok = await call("/platform/auth/verify-otp", { method: "POST", body: { pending_token: pending, otp: lastOtp } });
  assert.equal(ok.status, 200);
  const me = await call("/platform/auth/me", { token: ok.body.token });
  assert.equal(me.body.data.email, admin.email);
  assert.equal(me.body.data.otp, undefined, "no secrets in the profile");
});

test("a tenant owner can't sign in to the console", async () => {
  const res = await call("/platform/auth/login", { method: "POST", body: { email: owner.email, password: PASSWORD } });
  assert.equal(res.status, 401);
});

test("console and tenant tokens never cross over", async () => {
  const consoleToken = await consoleLogin();
  assert.equal((await call("/members/me/access", { token: consoleToken })).status, 401);
  assert.equal((await call("/platform/overview", { token: tenantToken(owner) })).status, 401);
  // A superadmin's ordinary dashboard token isn't a console token either.
  assert.equal((await call("/platform/overview", { token: tenantToken(admin) })).status, 401);
  // Correct secret, wrong role: a console-audience token for a tenant owner.
  const forged = signJwt({ sub: String(owner._id) }, { audience: PLATFORM_AUDIENCE });
  assert.equal((await call("/platform/overview", { token: forged })).status, 401);
});

test("suspend blocks the tenant's staff and storefront; reactivate restores both", async () => {
  const consoleToken = await consoleLogin();
  const ownerToken = tenantToken(owner);
  assert.equal((await call("/members/me/access", { token: ownerToken })).status, 200);

  const noPassword = await call(`/platform/tenants/${shop._id}/suspend`, {
    method: "POST",
    token: consoleToken,
    body: { reason: "Unpaid invoice", confirm_password: "wrong-password" },
  });
  assert.equal(noPassword.status, 403, "password re-entry is enforced");

  const suspended = await call(`/platform/tenants/${shop._id}/suspend`, {
    method: "POST",
    token: consoleToken,
    body: { reason: "Unpaid invoice", confirm_password: PASSWORD },
  });
  assert.equal(suspended.status, 200, suspended.body.message);
  assert.equal(suspended.body.data.status, TENANT_STATUS.SUSPENDED);

  const blocked = await call("/members/me/access", { token: ownerToken });
  assert.equal(blocked.status, 403);
  assert.equal(blocked.body.jsonerr.code, TENANT_ERROR_CODE.UNAVAILABLE);
  const storefront = await fetch(`${base}/storefront/public`, { headers: { "X-Tenant-Slug": shop.slug } });
  assert.equal(storefront.status, 404);

  const again = await call(`/platform/tenants/${shop._id}/suspend`, {
    method: "POST",
    token: consoleToken,
    body: { reason: "Twice", confirm_password: PASSWORD },
  });
  assert.equal(again.status, 409, "only an active tenant can be suspended");

  const audit = await PlatformAuditLog.findOne({ tenant_id: shop._id, action: PLATFORM_AUDIT_ACTION.TENANT_SUSPEND }).lean();
  assert.equal(audit.reason, "Unpaid invoice");
  assert.equal(audit.actor_email, admin.email);

  const back = await call(`/platform/tenants/${shop._id}/reactivate`, {
    method: "POST",
    token: consoleToken,
    body: { confirm_password: PASSWORD },
  });
  assert.equal(back.status, 200);
  clearTenantStatusCache();
  assert.equal((await call("/members/me/access", { token: ownerToken })).status, 200);
});

test("the tenant hosting a superadmin can't be archived", async () => {
  const consoleToken = await consoleLogin();
  const res = await call(`/platform/tenants/${admin.tenant_id}/archive`, {
    method: "POST",
    token: consoleToken,
    body: { reason: "Should be refused", confirm_password: PASSWORD },
  });
  assert.equal(res.status, 409);
  const tenant = await Tenant.findById(admin.tenant_id).lean();
  assert.equal(tenant.status, TENANT_STATUS.ACTIVE);
});

test("locking a user ends their session; superadmins can't be locked", async () => {
  const consoleToken = await consoleLogin();
  const ownerToken = tenantToken(owner);
  // iat has 1s resolution; a token from the revoking second counts as revoked.
  await new Promise((r) => setTimeout(r, 1100));

  const lock = await call(`/platform/users/${owner._id}/lock`, {
    method: "POST",
    token: consoleToken,
    body: { reason: "Fraud review", confirm_password: PASSWORD },
  });
  assert.equal(lock.status, 200, lock.body.message);
  const blocked = await call("/members/me/access", { token: ownerToken });
  assert.ok([401, 403].includes(blocked.status));
  const login = await call("/auth/login", { method: "POST", body: { email: owner.email, password: PASSWORD } });
  assert.equal(login.status, 401);

  const unlock = await call(`/platform/users/${owner._id}/unlock`, {
    method: "POST",
    token: consoleToken,
    body: { confirm_password: PASSWORD },
  });
  assert.equal(unlock.status, 200);
  const user = await User.findById(owner._id).lean();
  assert.equal(user.locked_at, null);
  assert.equal(
    (await call("/members/me/access", { token: ownerToken })).status,
    401,
    "tokens issued before the lock stay revoked",
  );

  const self = await call(`/platform/users/${admin._id}/lock`, {
    method: "POST",
    token: consoleToken,
    body: { reason: "Should be refused", confirm_password: PASSWORD },
  });
  assert.equal(self.status, 403);
});

test("tenant list and detail carry stats but never secrets", async () => {
  const consoleToken = await consoleLogin();
  const list = await call(`/platform/tenants?search=${encodeURIComponent(`Platform Test ${run}`)}`, { token: consoleToken });
  assert.equal(list.status, 200);
  assert.equal(list.body.data.total, 1);
  assert.equal(list.body.data.items[0].stats.members, 1);

  const detail = await call(`/platform/tenants/${shop._id}`, { token: consoleToken });
  assert.equal(detail.status, 200);
  for (const key of Object.keys(detail.body.data)) {
    assert.ok(!/ciphertext|_iv$|_tag$|webhook/.test(key), `leaked ${key}`);
  }
  const members = await call(`/platform/tenants/${shop._id}/data/members`, { token: consoleToken });
  assert.equal(members.body.data.items.length, 1);
  assert.equal(members.body.data.items[0].user_id.password, undefined);
});
