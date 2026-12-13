// models/AbandonedCheckout.js
// A checkout an opted-in shopper started, kept for the cart reminder.

const crypto = require("crypto");
const { model, Schema } = require("mongoose");
const { buildSchema } = require("./base.model");
const { CHECKOUT_RECOVERY } = require("../constants/automation.constants");

const newToken = () => crypto.randomBytes(24).toString("hex");

const abandonedCheckoutSchema = buildSchema(
  {
    tenant_id: { type: Schema.Types.ObjectId, ref: "Tenant", required: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    first_name: { type: String, default: null, trim: true },
    items: {
      type: [
        {
          _id: false,
          product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
          quantity: { type: Number, min: 1, required: true },
        },
      ],
      default: [],
    },
    // Opens the shopper's saved cart from the email; never guessable.
    token: { type: String, default: newToken },
    activity_at: { type: Date, default: Date.now },
  },
  { softDelete: false },
);

abandonedCheckoutSchema.index({ tenant_id: 1, email: 1 }, { unique: true });
abandonedCheckoutSchema.index({ token: 1 }, { unique: true });
abandonedCheckoutSchema.index({ tenant_id: 1, activity_at: 1 });
abandonedCheckoutSchema.index({ activity_at: 1 }, { expireAfterSeconds: CHECKOUT_RECOVERY.TTL_DAYS * 86_400 });

module.exports = model("AbandonedCheckout", abandonedCheckoutSchema);
