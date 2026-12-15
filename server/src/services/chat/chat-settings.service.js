// services/chat/chat-settings.service.js
// Per-tenant chat settings and whether a person is around to answer.

const ChatSettings = require("../../models/ChatSettings");
const websocketService = require("../websocket.service");
const { isWithinHours } = require("../../utils/chatHours");
const { AVAILABILITY_MODE, CHAT_ROOM } = require("../../constants/chat.constants");

const EDITABLE_FIELDS = [
  "enabled",
  "bot_name",
  "greeting",
  "offline_message",
  "availability_mode",
  "timezone",
  "hours",
  "email_offline_replies",
];

const present = ({ _id, __v, tenant_id, created_at, ...rest }) => rest;

/** Saved settings, or the schema defaults when none are saved yet. */
async function getChatSettings(tenantId) {
  const doc = await ChatSettings.findOne({ tenant_id: tenantId }).lean();
  return present(doc ?? new ChatSettings({ tenant_id: tenantId }).toObject());
}

async function updateChatSettings(tenantId, patch) {
  const $set = Object.fromEntries(EDITABLE_FIELDS.filter((f) => patch[f] !== undefined).map((f) => [f, patch[f]]));
  const doc = await ChatSettings.findOneAndUpdate(
    { tenant_id: tenantId },
    { $set, $setOnInsert: { tenant_id: tenantId } },
    { upsert: true, returnDocument: "after", runValidators: true, setDefaultsOnInsert: true },
  ).lean();
  return present(doc);
}

/** Whether staff count as available now, per the tenant's chosen mode. */
async function isStaffAvailable(tenantId, settings) {
  if (settings.availability_mode === AVAILABILITY_MODE.ALWAYS) return true;
  if (settings.availability_mode === AVAILABILITY_MODE.STAFF_ONLINE) {
    return (await websocketService.roomSize(CHAT_ROOM.staff(tenantId))) > 0;
  }
  return isWithinHours(settings.hours, settings.timezone);
}

/** What the storefront widget needs; "{site}" is filled in client-side. */
async function getPublicChatConfig(tenantId) {
  const settings = await getChatSettings(tenantId);
  if (!settings.enabled) return { enabled: false };
  return {
    enabled: true,
    bot_name: settings.bot_name,
    greeting: settings.greeting,
    offline_message: settings.offline_message,
    online: await isStaffAvailable(tenantId, settings),
  };
}

module.exports = { getChatSettings, updateChatSettings, isStaffAvailable, getPublicChatConfig };
