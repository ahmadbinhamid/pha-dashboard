// models/Conversation.js
// One storefront visitor's chat thread with a tenant's staff.

const { model, Schema } = require("mongoose");
const { buildSchema } = require("./base.model");
const { CONVERSATION_STATUS, CLOSE_REASON, CHAT_TOPIC, BOT_STEP } = require("../constants/chat.constants");

const conversationSchema = buildSchema(
  {
    tenant_id: { type: Schema.Types.ObjectId, ref: "Tenant", required: true },
    status: { type: String, enum: Object.values(CONVERSATION_STATUS), default: CONVERSATION_STATUS.BOT },
    bot_step: { type: String, enum: Object.values(BOT_STEP), default: BOT_STEP.TOPIC },
    // The visitor already described their need, so skip the details question.
    details_given: { type: Boolean, default: false },
    topic: { type: String, enum: [...Object.values(CHAT_TOPIC), null], default: null },
    customer: {
      name: { type: String, default: "", trim: true },
      email: { type: String, default: "", trim: true, lowercase: true },
      phone: { type: String, default: "", trim: true },
    },
    assigned_to: { type: Schema.Types.ObjectId, ref: "User", default: null },
    // Storefront page the chat started on, for context.
    page_url: { type: String, default: "" },
    last_message_at: { type: Date, default: Date.now },
    // Customer or staff lines only; the inactivity timer reads this.
    last_activity_at: { type: Date, default: Date.now },
    last_message_preview: { type: String, default: "" },
    last_sender: { type: String, default: null },
    unread_by_staff: { type: Number, default: 0 },
    unread_by_visitor: { type: Number, default: 0 },
    closed_at: { type: Date, default: null },
    close_reason: { type: String, enum: [...Object.values(CLOSE_REASON), null], default: null },
    // Throttles the "you have a reply" email so a burst sends one.
    last_offline_email_at: { type: Date, default: null },
  },
  { softDelete: false },
);

conversationSchema.index({ tenant_id: 1, status: 1, last_message_at: -1 });
conversationSchema.index({ tenant_id: 1, assigned_to: 1, last_message_at: -1 });
conversationSchema.index({ tenant_id: 1, "customer.email": 1 });
// The inactivity sweep scans every tenant's open threads by age.
conversationSchema.index({ status: 1, last_activity_at: 1 });

module.exports = model("Conversation", conversationSchema);
