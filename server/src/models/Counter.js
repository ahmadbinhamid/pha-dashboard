// models/Counter.js
// Atomic $inc sequences; _id is per tenant, e.g. "<tenantId>:order_number"

const { model, Schema } = require("mongoose");

const counterSchema = new Schema(
  {
    _id: { type: String, required: true },
    seq: { type: Number, default: 0 },
  },
  { versionKey: false },
);

module.exports = model("Counter", counterSchema);
