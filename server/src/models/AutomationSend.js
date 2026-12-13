// models/AutomationSend.js
// One automation email to one person; the unique key stops repeats.

const { model, Schema } = require("mongoose");
const { buildSchema } = require("./base.model");
const { AUTOMATION_KIND, AUTOMATION_SEND_STATUS } = require("../constants/automation.constants");

const automationSendSchema = buildSchema(
  {
    tenant_id: { type: Schema.Types.ObjectId, ref: "Tenant", required: true },
    automation_id: { type: Schema.Types.ObjectId, ref: "CampaignAutomation", required: true },
    kind: { type: String, enum: Object.values(AUTOMATION_KIND), required: true },
    // What triggered it: a cart visit, a signup or a customer's last order.
    key: { type: String, required: true },
    contact_id: { type: Schema.Types.ObjectId, ref: "Contact", required: true },
    checkout_id: { type: Schema.Types.ObjectId, ref: "AbandonedCheckout", default: null },
    status: { type: String, enum: Object.values(AUTOMATION_SEND_STATUS), default: AUTOMATION_SEND_STATUS.QUEUED },
    sent_at: { type: Date, default: null },
    error: { type: String, default: null },
  },
  { softDelete: false },
);

automationSendSchema.index({ automation_id: 1, key: 1 }, { unique: true });
// Per-kind sent/failed/skipped counts for the Automations tab.
automationSendSchema.index({ tenant_id: 1, kind: 1, status: 1 });

module.exports = model("AutomationSend", automationSendSchema);
