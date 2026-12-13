// models/CampaignAutomation.js
// One always-on marketing email per kind per tenant, e.g. abandoned cart.

const { model, Schema } = require("mongoose");
const { buildSchema } = require("./base.model");
const { AUTOMATION_KIND } = require("../constants/automation.constants");

const campaignAutomationSchema = buildSchema(
  {
    tenant_id: { type: Schema.Types.ObjectId, ref: "Tenant", required: true },
    kind: { type: String, enum: Object.values(AUTOMATION_KIND), required: true },
    // Hours or days, per AUTOMATION_DELAY[kind].unit.
    delay: { type: Number, required: true, min: 0 },
    subject: { type: String, default: "", trim: true },
    preheader: { type: String, default: "", trim: true },
    design: { type: Schema.Types.Mixed, default: null },
    body_html: { type: String, default: "" },
    enabled: { type: Boolean, default: false },
    // Carts and signups from before this are never emailed.
    enabled_at: { type: Date, default: null },
  },
  { softDelete: false },
);

campaignAutomationSchema.index({ tenant_id: 1, kind: 1 }, { unique: true });
campaignAutomationSchema.index({ enabled: 1 });

module.exports = model("CampaignAutomation", campaignAutomationSchema);
