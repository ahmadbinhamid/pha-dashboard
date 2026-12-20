// models/PlatformModule.js
// Central registry of modules and integrations a dealer can be given.

const { model, Schema } = require("mongoose");
const { buildSchema } = require("./base.model");
const { PERMISSION_GROUPS } = require("../config/permissions");
const { PERMISSIONS_VERSION } = require("../config/permissionUpgrades");
const { MODULE_KIND, MODULE_LIMITS } = require("../constants/module.constants");

const platformModuleSchema = buildSchema(
  {
    // Stored on tenants; immutable so a rename never orphans their grants.
    key: { type: String, required: true, trim: true, immutable: true },
    kind: { type: String, enum: Object.values(MODULE_KIND), required: true, immutable: true },
    name: { type: String, required: true, trim: true, maxlength: MODULE_LIMITS.NAME_MAX },
    description: { type: String, default: null, trim: true, maxlength: MODULE_LIMITS.DESCRIPTION_MAX },
    // Dashboard features this module unlocks; integrations gate by key instead.
    permission_groups: {
      type: [{ type: String, enum: PERMISSION_GROUPS.map((g) => g.key) }],
      default: [],
    },
    // Missing on older rows, which permission-upgrade.service carries over.
    permissions_version: { type: Number, default: PERMISSIONS_VERSION },
    // Off globally: hidden from onboarding and withheld from every dealer.
    is_active: { type: Boolean, default: true },
    sort_order: { type: Number, default: 0 },
    created_by: { type: Schema.Types.ObjectId, ref: "User", default: null },
  },
  { softDelete: false },
);

platformModuleSchema.index({ key: 1 }, { unique: true });
platformModuleSchema.index({ kind: 1, sort_order: 1 });

module.exports = model("PlatformModule", platformModuleSchema);
