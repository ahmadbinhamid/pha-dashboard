// services/platform/tenant-purge.service.test.js
// A purge removes every tenant row, keeps the audit and shared users. Mongo.

const test = require("node:test");
const { before, after } = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const mongoose = require("mongoose");
const config = require("../../config");
const { trackFixtureTenant } = require("../../testUtils/fixtureTenants");
const { registerTenantWithAdmin } = require("../tenant.service");
const { addMember } = require("../membership.service");
const { seedSystemRoles } = require("../role.service");
const { purgeTenant, sweepExpiredArchives } = require("./tenant-purge.service");
const Tenant = require("../../models/Tenant");
const User = require("../../models/User");
const Membership = require("../../models/Membership");
const PlatformAuditLog = require("../../models/PlatformAuditLog");
const { TENANT_STATUS } = require("../../constants/tenant.constants");
const { SYSTEM_ROLE } = require("../../constants/access.constants");
const { PLATFORM_AUDIT_ACTION } = require("../../constants/platform.constants");

const run = crypto.randomUUID().slice(0, 8);
const purgedIds = [];

before(() => mongoose.connect(config.mongoUri));
after(async () => {
  await PlatformAuditLog.collection.deleteMany({ tenant_id: { $in: purgedIds } });
  await mongoose.disconnect();
});

async function makeTenant(label) {
  const { tenant, user } = await registerTenantWithAdmin({
    company_name: `Purge ${label} ${run}`,
    first_name: "Owner",
    last_name: label,
    email: `purge-${label.toLowerCase()}-${run}@example.test`,
    password: "Correct-Horse-42",
  });
  trackFixtureTenant(tenant);
  return { tenant, user };
}

const archive = (id, deleteAfter = new Date()) =>
  Tenant.updateOne({ _id: id }, { $set: { status: TENANT_STATUS.ARCHIVED, delete_after: deleteAfter } });

test("purge deletes tenant rows and legacy stock, keeps people with other orgs", async () => {
  const { tenant, user: owner } = await makeTenant("Gone");
  const { tenant: other, user: otherOwner } = await makeTenant("Other");
  purgedIds.push(tenant._id);
  // The owner of "Gone" also works in "Other", so their account must survive.
  const roles = await seedSystemRoles(other._id);
  await addMember({ tenantId: other._id, userId: owner._id, roleId: roles[SYSTEM_ROLE.STAFF]._id });

  const { db } = mongoose.connection;
  const productId = new mongoose.Types.ObjectId();
  await db.collection("products").insertOne({ _id: productId, tenant_id: tenant._id, title: "Purge me", deleted_at: null });
  await db.collection("inventories").insertOne({ product: productId, quantity: 3 });
  await db.collection("counters").insertOne({ _id: `${tenant._id}:sku`, seq: 7 });

  await archive(tenant._id);
  const summary = await purgeTenant(tenant._id, { email: `tester-${run}` });

  assert.equal(summary.kept_users, 1);
  assert.equal(await Tenant.countDocuments({ _id: tenant._id }).setOptions({ withDeleted: true }), 0);
  assert.equal(await db.collection("products").countDocuments({ tenant_id: tenant._id }), 0);
  assert.equal(await db.collection("inventories").countDocuments({ product: productId }), 0);
  assert.equal(await db.collection("counters").countDocuments({ _id: `${tenant._id}:sku` }), 0);
  assert.equal(await Membership.countDocuments({ tenant_id: tenant._id }), 0);
  assert.equal(await db.collection("roles").countDocuments({ tenant_id: tenant._id }), 0);

  assert.ok(await User.exists({ _id: owner._id }), "member of another org keeps the account");
  assert.ok(await Membership.exists({ tenant_id: other._id, user_id: owner._id }));
  assert.ok(await User.exists({ _id: otherOwner._id }), "other tenants are untouched");

  const audit = await PlatformAuditLog.findOne({ tenant_id: tenant._id, action: PLATFORM_AUDIT_ACTION.TENANT_PURGE }).lean();
  assert.ok(audit, "the audit entry outlives the tenant");
  assert.equal(audit.tenant_name, tenant.name);
});

test("purge skips a tenant that was restored before the job ran", async () => {
  const { tenant } = await makeTenant("Restored");
  const result = await purgeTenant(tenant._id);
  assert.equal(result.skipped, "not_archived");
  assert.ok(await Tenant.exists({ _id: tenant._id }));
});

test("the sweep purges only archives past their grace period", async () => {
  const { tenant: due } = await makeTenant("Due");
  const { tenant: waiting } = await makeTenant("Waiting");
  purgedIds.push(due._id);
  await archive(due._id, new Date(Date.now() - 1000));
  await archive(waiting._id, new Date(Date.now() + 86_400_000));

  await sweepExpiredArchives();

  assert.equal(await Tenant.countDocuments({ _id: due._id }), 0);
  assert.ok(await Tenant.exists({ _id: waiting._id }));
});
