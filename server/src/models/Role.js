// models/Role.js

const { model, Schema } = require("mongoose");
const { buildSchema } = require("./base.model");
const { ALL_PERMISSIONS } = require("../config/permissions");
const { PERMISSIONS_VERSION } = require("../config/permissionUpgrades");

/** Tenant role; permissions are `group.action` keys from config/permissions */
const roleSchema = buildSchema({
  tenant_id: { type: Schema.Types.ObjectId, ref: "Tenant", required: true },
  name: { type: String, required: true, trim: true },
  description: { type: String, default: null, trim: true },
  permissions: {
    type: [{ type: String, enum: ALL_PERMISSIONS }],
    default: [],
  },
  // Missing on older roles, which permission-upgrade.service then carries over.
  permissions_version: { type: Number, default: PERMISSIONS_VERSION },
  // Seeded with the tenant; can't be edited or deleted. See SYSTEM_ROLE.
  is_system: { type: Boolean, default: false },
});

// One name per tenant; partial on deleted_at so a deleted role's name frees up.
roleSchema.index(
  { tenant_id: 1, name: 1 },
  { unique: true, partialFilterExpression: { deleted_at: null } },
);

module.exports = model("Role", roleSchema);
