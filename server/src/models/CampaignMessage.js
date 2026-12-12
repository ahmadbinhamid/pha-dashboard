// models/CampaignMessage.js
// One recipient of a Mailjet campaign run, with its tracking timestamps.

const { model, Schema } = require("mongoose");
const { buildSchema } = require("./base.model");
const { MESSAGE_STATUS } = require("../constants/campaign.constants");

const campaignMessageSchema = buildSchema(
  {
    tenant_id: { type: Schema.Types.ObjectId, ref: "Tenant", required: true },
    run_id: { type: Schema.Types.ObjectId, ref: "CampaignRun", required: true },
    campaign_id: { type: Schema.Types.ObjectId, ref: "Campaign", required: true },
    contact_id: { type: Schema.Types.ObjectId, ref: "Contact", required: true },
    // Null when the contact was deleted between fan-out and send.
    email: { type: String, default: null },
    status: { type: String, enum: Object.values(MESSAGE_STATUS), default: MESSAGE_STATUS.QUEUED },
    provider_message_id: { type: String, default: null },
    error: { type: String, default: null },
    sent_at: { type: Date, default: null },
    // First occurrence only, so repeat opens or webhook retries count once.
    delivered_at: { type: Date, default: null },
    opened_at: { type: Date, default: null },
    clicked_at: { type: Date, default: null },
    bounced_at: { type: Date, default: null },
    spam_at: { type: Date, default: null },
    blocked_at: { type: Date, default: null },
    unsubscribed_at: { type: Date, default: null },
  },
  { softDelete: false },
);

// A retried batch job can't create a second message for one recipient.
campaignMessageSchema.index({ run_id: 1, contact_id: 1 }, { unique: true });
campaignMessageSchema.index({ run_id: 1, status: 1 });

module.exports = model("CampaignMessage", campaignMessageSchema);
