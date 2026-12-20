// routes/superAdminPortal.http.test.js
// Onboarding, dealer creation, module gating and impersonation. Mongo.

const test = require("node:test");
const { before, after, mock } = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const mongoose = require("mongoose");
const config = require("../config");
const app = require("../app");
const { trackFixtureTenant } = require("../testUtils/fixtureTenants");
const emailService = require("../services/email/email.service");
const { registerTenantWithAdmin } = require("../services/tenant.service");
const { createUser } = require("../services/user.service");
const { findMainWarehouse } = require("../services/location.service");
const { clearRegistryCache } = require("../services/module-registry.service");
const { signJwt } = require("../utils/auth/jwt");
const Tenant = require("../models/Tenant");
const User = require("../models/User");
const Role = require("../models/Role");
const Membership = require("../models/Membership");
const OnboardingApplication = require("../models/OnboardingApplication");
const ImpersonationSession = require("../models/ImpersonationSession");
const PlatformAuditLog = require("../models/PlatformAuditLog");
const { USER_ROLE, USER_STATUS } = require("../constants/user.constants");
const { SYSTEM_ROLE } = require("../constants/access.constants");
const { ONBOARDING_STATUS } = require("../constants/onboarding.constants");
const { PLATFORM_AUDIENCE, PLATFORM_AUDIT_ACTION } = require("../constants/platform.constants");

const PASSWORD = "Correct-Horse-42";
const run = crypto.randomUUID().slice(0, 8);
const mail = { onboarding: [], submitted: [], welcome: [], setPassword: [] };
let server;
let base;
let shop;
let owner;
let admin;
let consoleToken;

before(async () => {
  await mongoose.connect(config.mongoUri);
  server = app.listen(0, "127.0.0.1");
  await new Promise((r) => server.once("listening", r));
  base = `http://127.0.0.1:${server.address().port}/api/v1`;

  mock.method(emailService, "sendOnboardingInvite", async (args) => mail.onboarding.push(args));
  mock.method(emailService, "sendOnboardingSubmitted", async (args) => mail.submitted.push(args));
  mock.method(emailService, "sendDealerWelcome", async (args) => mail.welcome.push(args));
  mock.method(emailService, "sendTeamSetPassword", async (args) => mail.setPassword.push(args));
  mock.method(emailService, "sendTeamInvite", async () => {});

  ({ tenant: shop, user: owner } = await registerTenantWithAdmin({
    company_name: `Portal Shop ${run}`,
    first_name: "Owner",
    last_name: "One",
    email: `portal-owner-${run}@example.com`,
    password: PASSWORD,
  }));
  trackFixtureTenant(shop);
  admin = await createUser({
    tenant_id: shop._id,
    first_name: "Super",
    last_name: "Admin",
    email: `portal-super-${run}@example.com`,
    password: PASSWORD,
    role: USER_ROLE.SUPERADMIN,
    status: USER_STATUS.ACTIVE,
    verified_at: new Date(),
  });
  consoleToken = signJwt({ sub: String(admin._id), role: admin.role }, { audience: PLATFORM_AUDIENCE });
});

after(async () => {
  mock.restoreAll();
  const apps = await OnboardingApplication.find({ email: { $regex: run } }).select("tenant_id").lean();
  for (const a of apps) if (a.tenant_id) trackFixtureTenant(a.tenant_id);
  await OnboardingApplication.deleteMany({ email: { $regex: run } });
  await ImpersonationSession.deleteMany({ actor_id: admin._id });
  await User.deleteMany({ _id: admin._id });
  await PlatformAuditLog.collection.deleteMany({ actor_id: admin._id });
  await new Promise((r) => server.close(r));
  await mongoose.disconnect();
});

async function call(path, { method = "GET", token = consoleToken, body } = {}) {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, body: await res.json() };
}

const tenantToken = (user) => signJwt({ sub: String(user._id), role: user.role });
const tokenFrom = (url) => new URL(url).searchParams.get("token");

const BUSINESS = {
  business_name: `Brake Barn ${run}`,
  contact_name: "Dana Lee",
  email: `dana-${run}@example.com`,
  phone: "0400 000 000",
  address: "1 Spark St, Melbourne VIC 3000",
  employee_count: 8,
  notes: "Two sites",
};

async function submittedApplication(email = `client-${run}-${crypto.randomUUID().slice(0, 6)}@example.com`) {
  const invited = await call("/platform/onboarding", { method: "POST", body: { contact_name: "Dana", email } });
  assert.equal(invited.status, 201, invited.body.message);
  const token = tokenFrom(mail.onboarding.at(-1).formUrl);
  const business = { ...BUSINESS, email, business_name: `${BUSINESS.business_name} ${email.slice(0, 20)}` };
  const submit = await call(`/onboarding/token/${token}/submit`, {
    method: "POST",
    token: null,
    body: { business, requested_modules: ["inventory_management", "pos"], requested_integrations: ["ebay"] },
  });
  assert.equal(submit.status, 200, submit.body.message);
  return { id: invited.body.data._id, token, email };
}

test("dealer tokens can't reach any super admin endpoint", async () => {
  for (const path of ["/platform/onboarding", "/platform/modules?kind=module", "/platform/settings"]) {
    assert.equal((await call(path, { token: tenantToken(owner) })).status, 401, path);
  }
});

test("onboarding: invite, open, save, submit; selections activate nothing", async () => {
  const email = `flow-${run}@example.com`;
  const invited = await call("/platform/onboarding", { method: "POST", body: { contact_name: "Flo", email } });
  assert.equal(invited.status, 201);
  assert.equal(invited.body.data.status, ONBOARDING_STATUS.INVITATION_SENT);
  const token = tokenFrom(mail.onboarding.at(-1).formUrl);

  const form = await call(`/onboarding/token/${token}`, { token: null });
  assert.equal(form.status, 200);
  assert.ok(form.body.data.modules.some((m) => m.key === "inventory_management"), "registry drives the form");
  assert.equal(form.body.data.token_hash, undefined);

  const draft = await call(`/onboarding/token/${token}`, { method: "PUT", token: null, body: { business: { phone: "0411" } } });
  assert.equal(draft.status, 200);
  assert.equal(draft.body.data.status, ONBOARDING_STATUS.IN_PROGRESS);

  const incomplete = await call(`/onboarding/token/${token}/submit`, {
    method: "POST",
    token: null,
    body: { business: { business_name: "X" }, requested_modules: [] },
  });
  assert.equal(incomplete.status, 400);

  const unknown = await call(`/onboarding/token/${token}/submit`, {
    method: "POST",
    token: null,
    body: { business: { ...BUSINESS, email }, requested_modules: ["no_such_module"] },
  });
  assert.equal(unknown.status, 422);

  const before = mail.submitted.length;
  const done = await call(`/onboarding/token/${token}/submit`, {
    method: "POST",
    token: null,
    body: { business: { ...BUSINESS, email }, requested_modules: ["crm"], requested_integrations: [] },
  });
  assert.equal(done.status, 200, done.body.message);
  assert.equal(done.body.data.status, ONBOARDING_STATUS.SUBMITTED);
  assert.equal(mail.submitted.length, before + 1, "super admins are told");
  assert.equal(await Tenant.exists({ onboarding_application_id: invited.body.data._id }), null);

  const again = await call(`/onboarding/token/${token}/submit`, {
    method: "POST",
    token: null,
    body: { business: { ...BUSINESS, email }, requested_modules: ["crm"] },
  });
  assert.equal(again.status, 409, "a submission is accepted once");

  const counts = await call("/platform/onboarding/counts");
  assert.ok(counts.body.data.pending >= 1);
});

test("create dealer: one click provisions everything, a second click is refused", async () => {
  const { id, email } = await submittedApplication();
  const wrongPassword = await call(`/platform/onboarding/${id}/create-dealer`, {
    method: "POST",
    body: { confirm_password: "not-the-password" },
  });
  assert.equal(wrongPassword.status, 403);

  const extra = { first_name: "Sam", last_name: "Stock", email: `sam-${run}@example.com`, role_key: "warehouse_staff" };
  const created = await call(`/platform/onboarding/${id}/create-dealer`, {
    method: "POST",
    body: { users: [extra], confirm_password: PASSWORD },
  });
  assert.equal(created.status, 201, created.body.message);
  assert.equal(created.body.data.status, ONBOARDING_STATUS.DEALER_CREATED);

  const tenant = await Tenant.findOne({ onboarding_application_id: id }).lean();
  trackFixtureTenant(tenant._id);
  assert.deepEqual(tenant.modules, ["inventory_management", "pos"]);
  assert.deepEqual(tenant.integrations, ["ebay"]);
  assert.equal(tenant.employee_count, 8);
  assert.equal(tenant.primary_contact_name, "Dana Lee");
  assert.ok(await findMainWarehouse(tenant._id), "a new dealer can hold stock");

  const roles = await Role.find({ tenant_id: tenant._id }).select("name").lean();
  for (const name of [SYSTEM_ROLE.ADMIN, SYSTEM_ROLE.STAFF, "Manager", "Warehouse Staff", "Accounts"]) {
    assert.ok(roles.some((r) => r.name === name), `role ${name}`);
  }
  const ownerAccount = await User.findOne({ email, tenant_id: tenant._id }).lean();
  assert.equal(ownerAccount.status, USER_STATUS.INVITED, "no password is set or emailed");
  const ownerMembership = await Membership.findOne({ tenant_id: tenant._id, user_id: ownerAccount._id }).populate("role_id").lean();
  assert.equal(ownerMembership.role_id.name, SYSTEM_ROLE.ADMIN);
  assert.ok(mail.welcome.some((m) => m.to === email && m.actionUrl.includes("/set-password?token=")));
  assert.ok(mail.setPassword.some((m) => m.to === extra.email));

  const twice = await call(`/platform/onboarding/${id}/create-dealer`, { method: "POST", body: { confirm_password: PASSWORD } });
  assert.equal(twice.status, 409);
  assert.equal(await Tenant.countDocuments({ onboarding_application_id: id }), 1);

  const audit = await PlatformAuditLog.findOne({ action: PLATFORM_AUDIT_ACTION.DEALER_CREATE, tenant_id: tenant._id }).lean();
  assert.equal(String(audit.actor_id), String(admin._id));
  assert.equal(audit.actor_name, "Super Admin");
});

test("create dealer: a failure leaves no partial tenant and can be retried", async () => {
  const { id, email } = await submittedApplication();
  const clash = { first_name: "Dup", last_name: "User", email, role_key: "staff" };
  const failed = await call(`/platform/onboarding/${id}/create-dealer`, {
    method: "POST",
    body: { users: [clash], confirm_password: PASSWORD },
  });
  assert.equal(failed.status, 422);
  assert.equal(await Tenant.exists({ onboarding_application_id: id }), null);
  const app = await OnboardingApplication.findById(id).lean();
  assert.equal(app.creating_at, null, "the lock is released");

  const retried = await call(`/platform/onboarding/${id}/create-dealer`, { method: "POST", body: { confirm_password: PASSWORD } });
  assert.equal(retried.status, 201, retried.body.message);
  trackFixtureTenant((await Tenant.findOne({ onboarding_application_id: id }).lean())._id);
});

test("modules gate permissions at the API; integrations gate connections", async () => {
  await Tenant.updateOne({ _id: shop._id }, { $set: { modules: ["inventory_management"], integrations: [] } });
  clearRegistryCache();
  const token = tenantToken(owner);

  const access = await call("/members/me/access", { token });
  assert.equal(access.status, 200);
  assert.ok(access.body.data.permissions.includes("products.view"));
  assert.ok(access.body.data.permissions.includes("settings.view"), "ungated groups stay");
  for (const p of ["campaigns.view", "contacts.view", "automations.view", "businesses.view", "one_time_discounts.view"]) {
    assert.ok(!access.body.data.permissions.includes(p), `${p} belongs to a disabled module`);
  }
  assert.deepEqual(access.body.data.modules, ["inventory_management"]);

  assert.equal((await call("/campaigns", { token })).status, 403);
  assert.equal((await call("/ebay/oauth/connect-url", { token })).status, 403);

  // null is every pre-registry tenant: all active modules.
  await Tenant.updateOne({ _id: shop._id }, { $set: { modules: null, integrations: null } });
  const legacy = await call("/members/me/access", { token });
  assert.ok(legacy.body.data.permissions.includes("campaigns.view"));
});

test("console module toggles are audited with before and after", async () => {
  const res = await call(`/platform/tenants/${shop._id}/modules`, {
    method: "PUT",
    body: { modules: ["crm"], confirm_password: PASSWORD },
  });
  assert.equal(res.status, 200, res.body.message);
  assert.deepEqual(res.body.data.enabled_modules, ["crm"]);
  const entry = await PlatformAuditLog.findOne({ action: PLATFORM_AUDIT_ACTION.TENANT_MODULES_UPDATE, tenant_id: shop._id })
    .sort({ created_at: -1 })
    .lean();
  assert.deepEqual(entry.after.modules, ["crm"]);
  assert.ok(entry.before.modules.length > 1);
  await Tenant.updateOne({ _id: shop._id }, { $set: { modules: null } });
});

test("impersonation: acts as the dealer's Admin, attributed to the super admin", async () => {
  const started = await call(`/platform/tenants/${shop._id}/impersonate`, {
    method: "POST",
    body: { reason: "Support ticket 42", confirm_password: PASSWORD },
  });
  assert.equal(started.status, 201, started.body.message);
  const token = decodeURIComponent(new URL(started.body.data.url).hash.replace("#token=", ""));

  const access = await call("/members/me/access", { token });
  assert.equal(access.status, 200);
  assert.equal(access.body.data.is_tenant_admin, true);
  assert.equal(String(access.body.data.tenant_id), String(shop._id));
  assert.equal(access.body.data.impersonation.actor_email, admin.email);

  const write = await call("/category", { method: "POST", token, body: { name: `Imp ${run}` } });
  assert.ok(write.status < 500, write.body.message);
  await new Promise((r) => setTimeout(r, 100));
  const sessionId = started.body.data.session._id;
  const action = await PlatformAuditLog.findOne({ action: PLATFORM_AUDIT_ACTION.IMPERSONATION_ACTION, impersonation_session_id: sessionId }).lean();
  assert.ok(action, "the write is in the audit log");
  assert.equal(String(action.actor_id), String(admin._id));
  assert.equal(action.meta.method, "POST");

  assert.equal((await call("/auth/change-password", { method: "POST", token, body: {} })).status, 403);
  assert.equal((await call("/platform/overview", { token })).status, 401, "not a console token");

  assert.equal((await call("/impersonation/exit", { method: "POST", token })).status, 200);
  assert.equal((await call("/members/me/access", { token })).status, 401, "ended sessions are dead");
  const ended = await ImpersonationSession.findById(sessionId).lean();
  assert.ok(ended.ended_at);
});

test("audit entries can't be edited or deleted", async () => {
  const entry = await PlatformAuditLog.findOne({ actor_id: admin._id }).lean();
  await assert.rejects(PlatformAuditLog.updateOne({ _id: entry._id }, { $set: { action: "auth.login" } }));
  await assert.rejects(PlatformAuditLog.deleteOne({ _id: entry._id }));
  const doc = await PlatformAuditLog.findById(entry._id);
  doc.reason = "changed";
  await assert.rejects(doc.save());
});
