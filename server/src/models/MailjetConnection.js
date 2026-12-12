// models/MailjetConnection.js
// One tenant's own Mailjet account: encrypted keys, sender and webhook token.

const { model, Schema } = require("mongoose");
const { buildSchema } = require("./base.model");
const { CONNECTION_STATUS } = require("../constants/tenant.constants");
const { SENDER_STATUS } = require("../constants/mailjet.constants");

const mailjetConnectionSchema = buildSchema(
  {
    tenant_id: { type: Schema.Types.ObjectId, ref: "Tenant", required: true },
    api_key: { type: String, required: true, trim: true },
    // packCiphertext() output; only mailjet-connection.service decrypts it.
    secret_key_ct: { type: String, required: true, select: false },
    status: { type: String, enum: Object.values(CONNECTION_STATUS), default: CONNECTION_STATUS.CONNECTED },
    account_email: { type: String, default: null },
    connected_at: { type: Date, default: Date.now },
    last_error: { type: String, default: null },
    sender_email: { type: String, default: null, lowercase: true, trim: true },
    sender_name: { type: String, default: null, trim: true },
    sender_status: { type: String, enum: Object.values(SENDER_STATUS), default: SENDER_STATUS.NONE },
    // In the callback URL path; it is what ties an event to this tenant.
    webhook_token: { type: String, required: true },
    webhook_registered_at: { type: Date, default: null },
    webhook_error: { type: String, default: null },
  },
  { softDelete: false },
);

mailjetConnectionSchema.index({ tenant_id: 1 }, { unique: true });
mailjetConnectionSchema.index({ webhook_token: 1 }, { unique: true });

module.exports = model("MailjetConnection", mailjetConnectionSchema);
