// services/permission-upgrade.service.js
// Runs at startup, once per document, so a catalogue split removes no access.

const Role = require("../models/Role");
const PlatformModule = require("../models/PlatformModule");
const { logger } = require("../loaders/logging");
const {
  PERMISSIONS_VERSION,
  PERMISSION_GRANTS,
  RETIRED_PERMISSIONS,
  MODULE_GROUP_GRANTS,
} = require("../config/permissionUpgrades");

/** Pipeline adding each grant whose source is held, minus retired keys. */
function grantPipeline(field, grants, retired = []) {
  const held = { $ifNull: [`$${field}`, []] };
  const added = Object.entries(grants).map(([source, extra]) => ({ $cond: [{ $in: [source, held] }, extra, []] }));
  return [
    {
      $set: {
        [field]: { $setDifference: [{ $setUnion: [held, ...added] }, retired] },
        permissions_version: PERMISSIONS_VERSION,
      },
    },
  ];
}

// One atomic write per document: an interrupted run just resumes next start.
async function upgrade(Model, filter, pipeline) {
  const outdated = { ...filter, permissions_version: { $ne: PERMISSIONS_VERSION } };
  return (await Model.updateMany(outdated, pipeline, { updatePipeline: true })).modifiedCount;
}

const upgradeRoles = (filter = {}) =>
  upgrade(Role, filter, grantPipeline("permissions", PERMISSION_GRANTS, RETIRED_PERMISSIONS));

const upgradeModules = (filter = {}) => upgrade(PlatformModule, filter, grantPipeline("permission_groups", MODULE_GROUP_GRANTS));

/** Modules first, so a new group is never briefly owned by no module. */
async function upgradeStoredPermissions() {
  const modules = await upgradeModules();
  const roles = await upgradeRoles();
  if (modules || roles) logger.info({ message: `Permission upgrade: ${roles} role(s), ${modules} module(s)` });
}

module.exports = { upgradeRoles, upgradeModules, upgradeStoredPermissions };
