// models/DashboardLayout.js
// One person's home page arrangement in one organisation.

const { model, Schema } = require("mongoose");
const { buildSchema } = require("./base.model");
const { DASHBOARD_WIDGET, WIDGET_SIZE } = require("../constants/dashboard.constants");

const WIDGET_KEYS = Object.values(DASHBOARD_WIDGET);

const placedWidgetSchema = new Schema(
  {
    key: { type: String, enum: WIDGET_KEYS, required: true },
    size: { type: String, enum: Object.values(WIDGET_SIZE), required: true },
  },
  { _id: false },
);

const dashboardLayoutSchema = buildSchema(
  {
    tenant_id: { type: Schema.Types.ObjectId, ref: "Tenant", required: true },
    user_id: { type: Schema.Types.ObjectId, ref: "User", required: true },
    widgets: { type: [placedWidgetSchema], default: [] },
    // Kept apart, so a widget released later shows up instead of hiding.
    hidden: { type: [{ type: String, enum: WIDGET_KEYS }], default: [] },
  },
  { softDelete: false },
);

dashboardLayoutSchema.index({ tenant_id: 1, user_id: 1 }, { unique: true });

module.exports = model("DashboardLayout", dashboardLayoutSchema);
