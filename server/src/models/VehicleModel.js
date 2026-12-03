// models/VehicleModel.js
// Shared catalog (tenant_id null) plus custom entries private to one tenant.

const { model, Schema } = require("mongoose");
const { buildSchema } = require("./base.model");

const vehicleModelSchema = buildSchema(
  {
    // null = shared; {tenant_id: null} also matches older docs missing the field
    tenant_id: { type: Schema.Types.ObjectId, ref: "Tenant", default: null },
    make: { type: String, required: true, trim: true },
    model: { type: String, required: true, trim: true },
    model_code: { type: String, default: "", trim: true },
    year_from: { type: Number, required: true },
    year_to: { type: Number, default: null },
  },
  { softDelete: false },
);

// Same make/model/code may exist once shared and once per tenant.
vehicleModelSchema.index({ tenant_id: 1, make: 1, model: 1, model_code: 1 }, { unique: true });

module.exports = model("VehicleModel", vehicleModelSchema);
