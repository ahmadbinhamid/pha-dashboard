// models/CampaignLinkClick.js
// One recipient's clicks on one link of one campaign run.

const { model, Schema } = require("mongoose");
const { buildSchema } = require("./base.model");

const campaignLinkClickSchema = buildSchema(
  {
    tenant_id: { type: Schema.Types.ObjectId, ref: "Tenant", required: true },
    run_id: { type: Schema.Types.ObjectId, ref: "CampaignRun", required: true },
    campaign_id: { type: Schema.Types.ObjectId, ref: "Campaign", required: true },
    // Position in the run's frozen `links`, so the URL is stored once per run.
    link_index: { type: Number, required: true },
    contact_id: { type: Schema.Types.ObjectId, ref: "Contact", required: true },
    clicks: { type: Number, default: 1 },
    last_clicked_at: { type: Date, default: Date.now },
  },
  { softDelete: false },
);

// One row per person per link, so unique clicks are a plain count.
campaignLinkClickSchema.index({ run_id: 1, link_index: 1, contact_id: 1 }, { unique: true });
campaignLinkClickSchema.index({ tenant_id: 1, campaign_id: 1 });

module.exports = model("CampaignLinkClick", campaignLinkClickSchema);
