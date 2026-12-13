// models/ChatSettings.js
// One tenant's storefront chat: on/off, greeting and when staff are around.

const { model, Schema } = require("mongoose");
const { buildSchema } = require("./base.model");
const { AVAILABILITY_MODE, CHAT_DEFAULTS } = require("../constants/chat.constants");

const hoursSchema = new Schema(
  {
    // 0 = Sunday, as Date#getDay.
    day: { type: Number, min: 0, max: 6, required: true },
    open: { type: String, required: true },
    close: { type: String, required: true },
  },
  { _id: false },
);

const chatSettingsSchema = buildSchema(
  {
    tenant_id: { type: Schema.Types.ObjectId, ref: "Tenant", required: true, unique: true },
    enabled: { type: Boolean, default: false },
    bot_name: { type: String, default: CHAT_DEFAULTS.BOT_NAME, trim: true },
    // "{site}" becomes the store name.
    greeting: { type: String, default: CHAT_DEFAULTS.GREETING, trim: true },
    offline_message: { type: String, default: CHAT_DEFAULTS.OFFLINE_MESSAGE, trim: true },
    availability_mode: { type: String, enum: Object.values(AVAILABILITY_MODE), default: AVAILABILITY_MODE.HOURS },
    timezone: { type: String, default: CHAT_DEFAULTS.TIMEZONE },
    hours: { type: [hoursSchema], default: () => CHAT_DEFAULTS.HOURS.map((h) => ({ ...h })) },
    // Email the customer a staff reply they weren't online to see.
    email_offline_replies: { type: Boolean, default: true },
  },
  { softDelete: false },
);

module.exports = model("ChatSettings", chatSettingsSchema);
