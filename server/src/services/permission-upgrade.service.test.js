// services/permission-upgrade.service.test.js
// Old roles and modules keep their access when the catalogue splits. Mongo.

const test = require("node:test");
const { before, after } = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const mongoose = require("mongoose");
const config = require("../config");
const Role = require("../models/Role");
const PlatformModule = require("../models/PlatformModule");
const { upgradeRoles, upgradeModules } = require("./permission-upgrade.service");
const { fixtureId } = require("../testUtils/fixtureTenants");
const { isValidPermission, PERMISSION_GROUPS } = require("../config/permissions");
const { PERMISSION_GRANTS, MODULE_GROUP_GRANTS } = require("../config/permissionUpgrades");
const { DASHBOARD_WIDGET } = require("../constants/dashboard.constants");

const tenant_id = fixtureId();
const moduleKey = `upgrade_test_${crypto.randomUUID().slice(0, 8)}`;

before(() => mongoose.connect(config.mongoUri));
after(async () => {
  await PlatformModule.collection.deleteOne({ key: moduleKey });
  await mongoose.disconnect();
});

// The raw driver, as these documents predate permissions_version.
async function oldRole(permissions) {
  const { insertedId } = await Role.collection.insertOne({ tenant_id, name: crypto.randomUUID(), permissions, deleted_at: null });
  return insertedId;
}

test("every grant names real permissions and every widget has one", () => {
  for (const p of Object.values(PERMISSION_GRANTS).flat()) assert.ok(isValidPermission(p), p);
  for (const w of Object.values(DASHBOARD_WIDGET)) assert.ok(PERMISSION_GRANTS["dashboard.view"].includes(`dashboard.${w}`), w);
  const groups = new Set(PERMISSION_GROUPS.map((g) => g.key));
  for (const g of Object.values(MODULE_GROUP_GRANTS).flat()) assert.ok(groups.has(g), g);
});

test("an old role gains only what it could already do, once", async () => {
  const id = await oldRole(["dashboard.view", "campaigns.view", "campaigns.export", "discounts.create"]);
  const none = await oldRole(["orders.view"]);
  await upgradeRoles({ tenant_id });

  const role = await Role.findById(id);
  for (const p of ["dashboard.revenue", "contacts.view", "contacts.export", "one_time_discounts.send"]) {
    assert.ok(role.permissions.includes(p), p);
  }
  assert.ok(!role.permissions.includes("contacts.update"));
  assert.ok(!role.permissions.includes("campaigns.export"));
  assert.deepEqual([...(await Role.findById(none)).permissions], ["orders.view"]);

  // What an Admin removes afterwards must not come back on the next start.
  role.permissions = ["dashboard.view"];
  await role.save();
  assert.equal(await upgradeRoles({ tenant_id }), 0);
  assert.deepEqual([...(await Role.findById(id)).permissions], ["dashboard.view"]);
});

test("a module owning campaigns also owns the groups split from it", async () => {
  await PlatformModule.collection.insertOne({ key: moduleKey, kind: "module", name: "Old", permission_groups: ["campaigns"], is_active: false });
  await upgradeModules({ key: moduleKey });
  const row = await PlatformModule.findOne({ key: moduleKey }).lean();
  assert.deepEqual([...row.permission_groups].sort(), ["automations", "campaigns", "contacts", "feedback", "follow_ups"]);
});
