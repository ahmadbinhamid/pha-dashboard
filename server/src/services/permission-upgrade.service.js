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

const asStages = (grants) => Object.entries(grants).sort(([a], [b]) => a - b);

// One stage per version, so a later grant can build on an earlier one.
function grantStage(field, version, grants) {
  const held = { $ifNull: [`$${field}`, []] };
  const added = Object.entries(grants).map(([source, extra]) => ({ $cond: [{ $in: [source, held] }, extra, []] }));
  // Only newer grants: re-running old ones would undo an Admin's removals.
  const isOlder = { $lt: [{ $ifNull: ["$permissions_version", 0] }, Number(version)] };
  return { $set: { [field]: { $cond: [isOlder, { $setUnion: [held, ...added] }, held] } } };
}

/** Pipeline applying the grants a document hasn't had, minus retired keys. */
function grantPipeline(field, grants, retired = []) {
  return [
    ...asStages(grants).map(([version, versionGrants]) => grantStage(field, version, versionGrants)),
    { $set: { [field]: { $setDifference: [`$${field}`, retired] }, permissions_version: PERMISSIONS_VERSION } },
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
