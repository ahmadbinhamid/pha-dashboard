// services/chat/chat-alerts.service.js
// Who hears about a chat: staff bells, the store inbox, an away customer.

const Conversation = require("../../models/Conversation");
const membershipService = require("../membership.service");
const notificationService = require("../notification.service");
const emailService = require("../email/email.service");
const websocketService = require("../websocket.service");
const { preview } = require("./chat-message.service");
const { getCompanyProfile } = require("../tenant-settings.service");
const { getSeoSettings } = require("../seo/seo-settings.service");
const { CHAT_PERMISSION, ownerId } = require("./chat-access.service");
const { CHAT_ROOM, CHAT_TOPIC_LABEL } = require("../../constants/chat.constants");
const { logger } = require("../../loaders/logging");

// One "you have a reply" email per burst of staff messages.
const OFFLINE_EMAIL_GAP_MS = 10 * 60 * 1000;

const customerLabel = (c) => c?.name || c?.email || "A visitor";

/** Store name, inbox link base and reply-to for chat emails. */
async function storeContext(tenantId) {
  const [seo, profile] = await Promise.all([getSeoSettings(tenantId), getCompanyProfile(tenantId)]);
  return { siteName: seo.site_name, storefrontUrl: seo.storefront_url.replace(/\/$/, ""), profile };
}

/** Bell for the assignee, else everyone who can read messages. */
async function recipientsFor(conv) {
  if (conv.assigned_to) {
    const id = conv.assigned_to._id ?? conv.assigned_to;
    return (await membershipService.hasPermission(id, conv.tenant_id, CHAT_PERMISSION.VIEW)) ? [id] : [];
  }
  return (await membershipService.listUsersWithPermission(conv.tenant_id, CHAT_PERMISSION.VIEW)).map((u) => u._id);
}

/** The greeter handed a thread to staff: ring the bell. */
async function announceToStaff(conv) {
  const topic = conv.topic ? ` about ${CHAT_TOPIC_LABEL[conv.topic].toLowerCase()}` : "";
  await notificationService.notifyChat(conv.tenant_id, await recipientsFor(conv), {
    title: "New chat",
    message: `${customerLabel(conv.customer)} started a chat${topic}.`,
    conversationId: conv._id,
  });
}

/** Each later customer message, with the text staff would otherwise miss. */
async function announceMessage(conv, { reopened = false } = {}) {
  const label = customerLabel(conv.customer);
  await notificationService.notifyChat(conv.tenant_id, await recipientsFor(conv), {
    title: reopened ? `${label} reopened their chat` : `Message from ${label}`,
    message: conv.last_message_preview,
    conversationId: conv._id,
  });
}

/** Tells one teammate a thread is now theirs. */
async function announceAssignment(conv, assigneeId, assignerName, note) {
  const handover = `${assignerName} assigned you the chat with ${customerLabel(conv.customer)}.`;
  await notificationService.notifyChat(conv.tenant_id, [assigneeId], {
    title: "Chat assigned to you",
    message: note ? `${handover} Note: ${preview(note)}` : handover,
    conversationId: conv._id,
  });
}

/** An internal note on someone else's chat rings that person's bell. */
async function announceNote(conv, author, authorName, note) {
  const owner = ownerId(conv);
  if (!owner || owner === String(author._id)) return;
  await notificationService.notifyChat(conv.tenant_id, await recipientsFor(conv), {
    title: `Note from ${authorName}`,
    message: preview(note),
    conversationId: conv._id,
  });
}

/** Emails the store's inbox when a chat arrives and nobody is online. */
async function emailStoreIfUnattended(conv, firstMessage) {
  if ((await websocketService.roomSize(CHAT_ROOM.staff(conv.tenant_id))) > 0) return;
  const { siteName, profile } = await storeContext(conv.tenant_id);
  if (!profile.email) return;
  await emailService.sendChatNewConversation({
    to: profile.email,
    customer: conv.customer,
    topic: conv.topic ? CHAT_TOPIC_LABEL[conv.topic] : null,
    message: firstMessage,
    siteName,
    companyProfile: profile,
  });
}

/** Emails a staff reply to a customer who has left, at most once a burst. */
async function emailCustomerIfAway(conv, body, staffName, settings) {
  if (!settings.email_offline_replies || !conv.customer?.email) return;
  const last = conv.last_offline_email_at ? new Date(conv.last_offline_email_at).getTime() : 0;
  if (Date.now() - last < OFFLINE_EMAIL_GAP_MS) return;
  if ((await websocketService.roomSize(CHAT_ROOM.conversation(conv._id))) > 0) return;
  // Claimed first so two quick replies can't both send.
  const claimed = await Conversation.updateOne(
    { _id: conv._id, last_offline_email_at: conv.last_offline_email_at ?? null },
    { $set: { last_offline_email_at: new Date() } },
  );
  if (!claimed.modifiedCount) return;
  const { siteName, storefrontUrl, profile } = await storeContext(conv.tenant_id);
  await emailService.sendChatReply({
    to: conv.customer.email,
    name: conv.customer.name,
    staffName,
    message: body,
    siteName,
    chatUrl: `${storefrontUrl}/?chat=open`,
    companyProfile: profile,
    tenantId: conv.tenant_id,
  });
}

/** Alerts must never fail the chat write that triggered them. */
const safely = (label, fn) => (...args) =>
  fn(...args).catch((err) => logger.warn({ message: `Chat alert failed: ${label}`, err: err.message }));

module.exports = {
  announceToStaff: safely("staff", announceToStaff),
  announceMessage: safely("message", announceMessage),
  announceAssignment: safely("assignment", announceAssignment),
  announceNote: safely("note", announceNote),
  emailStoreIfUnattended: safely("store email", emailStoreIfUnattended),
  emailCustomerIfAway: safely("customer email", emailCustomerIfAway),
};
