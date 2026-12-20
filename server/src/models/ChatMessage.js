// models/ChatMessage.js
// One line in a chat thread, or an internal note between staff.

const { model, Schema } = require("mongoose");
const { buildSchema } = require("./base.model");
const { MESSAGE_SENDER } = require("../constants/chat.constants");

const nameSchema = new Schema({ first_name: String, last_name: String }, { _id: false });
const optionSchema = new Schema({ value: String, label: String }, { _id: false });

// A shared stock listing, resolved server-side to the public storefront URL.
const linkSchema = new Schema(
  {
    product_id: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    title: { type: String, required: true },
    subtitle: { type: String, default: null },
    url: { type: String, required: true },
    image_url: { type: String, default: null },
  },
  { _id: false },
);

const chatMessageSchema = buildSchema(
  {
    tenant_id: { type: Schema.Types.ObjectId, ref: "Tenant", required: true },
    conversation_id: { type: Schema.Types.ObjectId, ref: "Conversation", required: true },
    sender: { type: String, enum: Object.values(MESSAGE_SENDER), required: true },
    user_id: { type: Schema.Types.ObjectId, ref: "User", default: null },
    // Copied at send time so history keeps names after a teammate leaves.
    author: { type: nameSchema, default: undefined },
    // Who an internal note was left for, when it came with a handover.
    note_for: { type: nameSchema, default: undefined },
    body: { type: String, required: true },
    // Quick replies the greeter offers; "contact_form" asks for details.
    options: { type: [optionSchema], default: undefined },
    prompt: { type: String, default: null },
    links: { type: [linkSchema], default: undefined },
  },
  { softDelete: false },
);

chatMessageSchema.index({ conversation_id: 1, created_at: 1 });

module.exports = model("ChatMessage", chatMessageSchema);
