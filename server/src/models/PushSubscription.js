// models/PushSubscription.js
// One browser that receives a user's push alerts, keyed by its endpoint.

const { model, Schema } = require("mongoose");
const { buildSchema } = require("./base.model");
const { PUSH_LIMITS } = require("../constants/push.constants");

const pushSubscriptionSchema = buildSchema(
  {
    // NOTE: no tenant_id; each alert's recipients are already tenant-scoped.
    user_id: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    endpoint: { type: String, required: true, unique: true },
    keys: {
      type: new Schema({ p256dh: { type: String, required: true }, auth: { type: String, required: true } }, { _id: false }),
      required: true,
    },
    last_seen_at: { type: Date, default: Date.now },
  },
  { softDelete: false },
);

pushSubscriptionSchema.index({ last_seen_at: 1 }, { expireAfterSeconds: PUSH_LIMITS.DEVICE_EXPIRY_SECONDS });

module.exports = model("PushSubscription", pushSubscriptionSchema);
