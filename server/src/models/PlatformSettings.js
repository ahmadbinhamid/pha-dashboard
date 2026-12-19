// models/PlatformSettings.js
// Console-editable platform settings; a single document keyed "global".

const { model, Schema } = require("mongoose");
const { buildSchema } = require("./base.model");
const { PLATFORM_SETTINGS_KEY } = require("../constants/platform-settings.constants");

const platformSettingsSchema = buildSchema(
  {
    key: { type: String, default: PLATFORM_SETTINGS_KEY, immutable: true },
    // null falls back to the env default in config.platform / config.invites.
    onboarding_link_days: { type: Number, default: null },
    activation_link_hours: { type: Number, default: null },
    impersonation_minutes: { type: Number, default: null },
    // Who hears about new onboarding submissions; empty means every super admin.
    notify_emails: { type: [String], default: [] },
    updated_by: { type: Schema.Types.ObjectId, ref: "User", default: null },
  },
  { softDelete: false },
);

platformSettingsSchema.index({ key: 1 }, { unique: true });

module.exports = model("PlatformSettings", platformSettingsSchema);
