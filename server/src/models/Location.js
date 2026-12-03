// models/Location.js

const { model, Schema } = require("mongoose");
const { buildSchema } = require("./base.model");

const locationSchema = buildSchema({
  // Required: without it every tenant could read/edit/delete any Location.
  tenant_id: { type: Schema.Types.ObjectId, ref: "Tenant", required: true, index: true },
  name: { type: String, required: true, trim: true },
  address: { type: String, default: null },
  is_active: { type: Boolean, default: true },
});

module.exports = model("Location", locationSchema);
