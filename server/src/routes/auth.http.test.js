// routes/auth.http.test.js
// Two-step sign-in, guess limits and session ending, via the app. Mongo.

const test = require("node:test");
const { before, after, mock } = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const mongoose = require("mongoose");
const config = require("../config");
const app = require("../app");
const { trackFixtureTenant } = require("../testUtils/fixtureTenants");
const emailService = require("../services/email/email.service");
const loginCode = require("../services/login-code.service");
const { registerTenantWithAdmin } = require("../services/tenant.service");
const { signJwt } = require("../utils/auth/jwt");
const User = require("../models/User");
const { LOGIN_CODE, LOGIN_PURPOSE, USER_STATUS } = require("../constants/user.constants");

const PASSWORD = "Correct-Horse-42";
const run = crypto.randomUUID().slice(0, 8);
let server;
let base;
let lastOtp = null;
let owner;

before(async () => {
  await mongoose.connect(config.mongoUri);
  server = app.listen(0, "127.0.0.1");
  await new Promise((r) => server.once("listening", r));
  base = `http://127.0.0.1:${server.address().port}/api/v1`;
  mock.method(emailService, "sendOTP", async ({ otp }) => {
    lastOtp = otp;
  });
  const { tenant, user } = await registerTenantWithAdmin({
    company_name: `Auth Test ${run}`,
    first_name: "Owner",
    last_name: "One",
    email: `auth-${run}@example.com`,
    password: PASSWORD,
  });
  trackFixtureTenant(tenant);
  owner = user;
});

after(async () => {
  mock.restoreAll();
  await new Promise((r) => server.close(r));
  await mongoose.disconnect();
});

async function call(path, { method = "POST", token, body } = {}) {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, body: await res.json() };
}

const profile = (token) => call("/user/profile", { method: "GET", token });
const signIn = (password = PASSWORD) => call("/auth/login", { body: { email: owner.email, password } });
const wrongCode = () => String((Number(lastOtp) + 1) % 1_000_000).padStart(6, "0");

test("an email address alone can't request or redeem a sign-in code", async () => {
  lastOtp = null;
  assert.equal((await call("/auth/resend-otp", { body: { email: owner.email } })).status, 400);
  assert.equal(lastOtp, null, "nothing was emailed");
  assert.equal((await call("/auth/verify-otp", { body: { email: owner.email, otp: "123456" } })).status, 400);
  const session = signJwt({ sub: String(owner._id) });
  assert.equal((await call("/auth/resend-otp", { body: { pending_token: session } })).status, 401);
});

test("open self-registration into an existing organisation is gone", async () => {
  assert.notEqual((await call("/auth/register", { body: { email: "x@example.com" } })).status, 200);
});

test("2FA: the password step is required, the code works once, tokens don't cross over", async () => {
  await User.updateOne({ _id: owner._id }, { $set: { two_factor_enabled: true } });
  const step1 = await signIn();
  assert.equal(step1.body.token, undefined);
  const { pending_token } = step1.body.data;
  assert.equal((await profile(pending_token)).status, 401);
  assert.equal((await call("/platform/auth/verify-otp", { body: { pending_token, otp: lastOtp } })).status, 401);

  assert.equal((await call("/auth/verify-otp", { body: { pending_token, otp: wrongCode() } })).status, 401);
  const ok = await call("/auth/verify-otp", { body: { pending_token, otp: lastOtp } });
  assert.equal(ok.status, 200, ok.body.message);
  assert.equal(ok.body.data.otp, undefined);
  assert.equal((await profile(ok.body.token)).status, 200);
  assert.equal((await call("/auth/verify-otp", { body: { pending_token, otp: lastOtp } })).status, 401, "single use");
});

test("2FA: guesses are capped per account, and asking for a new code doesn't reset them", async () => {
  const user = await User.findById(owner._id);
  await loginCode.sendLoginCode(user);
  const guesses = await Promise.allSettled(
    Array.from({ length: LOGIN_CODE.MAX_ATTEMPTS + 5 }, () => loginCode.consumeLoginCode(owner._id, wrongCode())),
  );
  assert.equal(guesses.filter((g) => g.reason?.message === "That code isn't right").length, LOGIN_CODE.MAX_ATTEMPTS);
  await assert.rejects(() => loginCode.consumeLoginCode(owner._id, lastOtp), (err) => err.status === 429, "even the right code");
  await assert.rejects(async () => loginCode.sendLoginCode(await User.findById(owner._id)), (err) => err.status === 429);

  await User.updateOne({ _id: owner._id }, { $set: { otp_window_at: new Date(Date.now() - LOGIN_CODE.WINDOW_MS - 1) } });
  await loginCode.sendLoginCode(await User.findById(owner._id));
  await loginCode.consumeLoginCode(owner._id, lastOtp);
});

test("turning 2FA off needs the password", async () => {
  const token = signJwt({ sub: String(owner._id) });
  const off = (body) => call("/user/two-factor", { method: "PATCH", token, body: { enabled: false, ...body } });
  assert.equal((await off({})).status, 400);
  assert.equal((await off({ current_password: "wrong-password" })).status, 400);
  assert.equal((await User.findById(owner._id)).two_factor_enabled, true);
  assert.equal((await off({ current_password: PASSWORD })).status, 200);
});

test("changing the password ends other sessions and keeps this one", async () => {
  const other = signJwt({ sub: String(owner._id), iat: Math.floor(Date.now() / 1000) - 60 });
  assert.equal((await profile(other)).status, 200);
  const changed = await call("/auth/change-password", {
    token: other,
    body: { current_password: PASSWORD, new_password: "Another-Horse-43" },
  });
  assert.equal(changed.status, 200, changed.body.message);
  assert.equal((await profile(other)).status, 401);
  assert.equal((await profile(changed.body.token)).status, 200);
  assert.equal((await signIn("Another-Horse-43")).status, 200);
});

test("a deactivated account's live token stops working", async () => {
  const token = signJwt({ sub: String(owner._id), iat: Math.floor(Date.now() / 1000) + 1 });
  await User.updateOne({ _id: owner._id }, { $set: { status: USER_STATUS.INACTIVE } });
  assert.equal((await profile(token)).status, 401);
  const pending = loginCode.pendingTokenFor(owner, LOGIN_PURPOSE.DASHBOARD);
  assert.equal((await call("/auth/resend-otp", { body: { pending_token: pending } })).status, 401);
});
