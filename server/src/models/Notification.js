// models/Notification.js
// One doc per (event, recipient), so per-user read state is a plain field.

const { model, Schema } = require("mongoose");
const { buildSchema } = require("./base.model");

const notificationSchema = buildSchema({
  tenant_id: { type: Schema.Types.ObjectId, ref: "Tenant", required: true, index: true },
  user_id: { type: Schema.Types.ObjectId, ref: "User", required: true },
  type: { type: String, required: true },
  title: { type: String, required: true },
  message: { type: String, required: true },
  data: { type: Schema.Types.Mixed, default: {} },
  read_at: { type: Date, default: null },
});

notificationSchema.index({ user_id: 1, created_at: -1 });
notificationSchema.index({ user_id: 1, read_at: 1 });

module.exports = model("Notification", notificationSchema);
