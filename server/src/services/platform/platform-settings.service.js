// services/platform/platform-settings.service.js
// System Settings: stored overrides resolved against env defaults.

const config = require("../../config");
const PlatformSettings = require("../../models/PlatformSettings");
const { recordAudit } = require("./platform-audit.service");
const { changedFields } = require("../../utils/auditValues");
const { PLATFORM_AUDIT_ACTION, AUDIT_TARGET } = require("../../constants/platform.constants");
const { PLATFORM_SETTINGS_KEY, PLATFORM_SETTINGS_CACHE_MS } = require("../../constants/platform-settings.constants");

const EDITABLE = ["onboarding_link_days", "activation_link_hours", "impersonation_minutes", "notify_emails"];

let cache = null;

function resolve(doc) {
  return {
    onboarding_link_days: doc?.onboarding_link_days ?? config.platform.onboardingLinkDays,
    activation_link_hours: doc?.activation_link_hours ?? config.invites.expiryHours,
    impersonation_minutes: doc?.impersonation_minutes ?? config.platform.impersonationMinutes,
    notify_emails: doc?.notify_emails ?? [],
    updated_at: doc?.updated_at ?? null,
  };
}

/** Effective settings, cached briefly; every field always has a value. */
async function getSettings() {
  if (cache && cache.expires > Date.now()) return cache.value;
  const doc = await PlatformSettings.findOne({ key: PLATFORM_SETTINGS_KEY }).lean();
  const value = resolve(doc);
  cache = { value, expires: Date.now() + PLATFORM_SETTINGS_CACHE_MS };
  return value;
}

async function updateSettings(changes, actor) {
  const before = await getSettings();
  const set = Object.fromEntries(EDITABLE.filter((f) => changes[f] !== undefined).map((f) => [f, changes[f]]));
  const doc = await PlatformSettings.findOneAndUpdate(
    { key: PLATFORM_SETTINGS_KEY },
    { $set: { ...set, updated_by: actor.user._id }, $setOnInsert: { key: PLATFORM_SETTINGS_KEY } },
    { upsert: true, returnDocument: "after" },
  ).lean();
  cache = null;
  const after = resolve(doc);

  const diff = changedFields(before, after, EDITABLE);
  if (diff) {
    await recordAudit({
      actor,
      action: PLATFORM_AUDIT_ACTION.SETTINGS_UPDATE,
      target: { type: AUDIT_TARGET.SETTINGS, id: PLATFORM_SETTINGS_KEY, label: "System settings" },
      ...diff,
    });
  }
  return after;
}

module.exports = { getSettings, updateSettings };
