// services/chat/chat.service.test.js
// Visitor and staff chat against Mongo, including tenant isolation.

const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const config = require("../../config");
const { fixtureId } = require("../../testUtils/fixtureTenants");
const Conversation = require("../../models/Conversation");
const emailService = require("../email/email.service");
const notificationService = require("../notification.service");
const chatSettings = require("./chat-settings.service");
const chatVisitor = require("./chat-visitor.service");
const chatInbox = require("./chat-inbox.service");
const chatInactivity = require("./chat-inactivity.service");
const { appendMessages } = require("./chat-message.service");
const {
  CONVERSATION_STATUS,
  CHAT_TOPIC,
  AVAILABILITY_MODE,
  MESSAGE_SENDER,
  CLOSE_REASON,
  CHAT_SYSTEM_LINE,
} = require("../../constants/chat.constants");

const SHOP_A = fixtureId();
const SHOP_B = fixtureId();
const STAFF = { _id: new mongoose.Types.ObjectId(), first_name: "Sam", last_name: "Lee" };

test.before(async () => {
  await mongoose.connect(config.mongoUri);
  for (const t of [SHOP_A, SHOP_B]) {
    await chatSettings.updateChatSettings(t, { enabled: true, availability_mode: AVAILABILITY_MODE.ALWAYS });
  }
});
test.after(() => mongoose.disconnect());

/** A thread taken through the greeter to staff, with contact details. */
async function handedOver(tenantId, email = "cust@example.com") {
  const { token } = await chatVisitor.startConversation(tenantId, { page_url: "/shop" });
  await chatVisitor.postVisitorMessage(tenantId, token, { topic: CHAT_TOPIC.PRODUCT });
  await chatVisitor.updateVisitorContact(tenantId, token, { name: "Jo", email, phone: "" });
  const thread = await chatVisitor.postVisitorMessage(tenantId, token, { body: "Brake pads for a 2015 Hilux" });
  return { token, thread };
}

test("a disabled store refuses chats", async () => {
  const shop = fixtureId();
  assert.deepEqual(await chatSettings.getPublicChatConfig(shop), { enabled: false });
  await assert.rejects(chatVisitor.startConversation(shop), (e) => e.status === 404);
});

test("the greeter runs in order and hands the thread to staff", async () => {
  const { thread } = await handedOver(SHOP_A);
  assert.equal(thread.conversation.status, CONVERSATION_STATUS.OPEN);
  const senders = thread.messages.map((m) => m.sender);
  assert.deepEqual(senders.slice(0, 2), [MESSAGE_SENDER.BOT, MESSAGE_SENDER.BOT]);
  assert.equal(thread.messages[2].body, "Finding a part");
  assert.match(thread.messages.at(-1).body, /team member/);
  assert.match(thread.messages[0].body, /Welcome to /);
  assert.ok(!thread.messages[0].body.includes("{site}"));
});

test("a token only opens its own thread in its own store", async () => {
  const { token } = await handedOver(SHOP_A);
  await assert.rejects(chatVisitor.getVisitorThread(SHOP_B, token), (e) => e.status === 401);
  await assert.rejects(chatVisitor.getVisitorThread(SHOP_A, "not-a-token"), (e) => e.status === 401);
});

test("staff only see and touch their own store's threads", async () => {
  const { thread } = await handedOver(SHOP_A, "iso@example.com");
  const id = thread.conversation._id;
  const fromB = await chatInbox.listConversations(SHOP_B, STAFF._id, { search: "iso@example.com" });
  assert.equal(fromB.total, 0);
  await assert.rejects(chatInbox.getConversation(SHOP_B, id), (e) => e.status === 404);
  await assert.rejects(chatInbox.postStaffMessage(SHOP_B, id, STAFF, { body: "hi" }), (e) => e.status === 404);
  const fromA = await chatInbox.listConversations(SHOP_A, STAFF._id, { search: "Hilux" });
  assert.ok(fromA.items.some((c) => String(c._id) === String(id)));
});

test("a staff reply claims the thread and emails an away customer once", async (t) => {
  const sent = t.mock.method(emailService, "sendChatReply", async () => true);
  const { token, thread } = await handedOver(SHOP_A, "away@example.com");
  const id = thread.conversation._id;
  assert.equal((await chatInbox.unreadCount(SHOP_A)).count > 0, true);

  const r1 = await chatInbox.postStaffMessage(SHOP_A, id, STAFF, { body: "We have them in stock." });
  await chatInbox.postStaffMessage(SHOP_A, id, STAFF, { body: "Want me to hold a set?" });
  assert.equal(r1.conversation.status, CONVERSATION_STATUS.PENDING);
  const stored = await Conversation.findById(id).lean();
  assert.equal(String(stored.assigned_to), String(STAFF._id));
  assert.equal(r1.message.author_name, "Sam Lee");
  assert.equal(sent.mock.callCount(), 1);
  assert.equal(sent.mock.calls[0].arguments[0].to, "away@example.com");

  const seen = await chatVisitor.getVisitorThread(SHOP_A, token);
  assert.equal(seen.conversation.unread_by_visitor, 2);
  assert.equal(seen.messages.at(-1).author_name, "Sam");
});

test("closing posts a note, and the customer writing again reopens it", async () => {
  const { token, thread } = await handedOver(SHOP_A);
  const id = thread.conversation._id;
  const closed = await chatInbox.updateConversation(SHOP_A, id, { status: CONVERSATION_STATUS.CLOSED }, STAFF);
  assert.equal(closed.conversation.status, CONVERSATION_STATUS.CLOSED);
  assert.equal(closed.messages.at(-1).sender, MESSAGE_SENDER.SYSTEM);

  const again = await chatVisitor.postVisitorMessage(SHOP_A, token, { body: "One more thing" });
  assert.equal(again.conversation.status, CONVERSATION_STATUS.OPEN);
});

test("only teammates who can see Messages can be assigned", async () => {
  const { thread } = await handedOver(SHOP_A);
  const stranger = new mongoose.Types.ObjectId();
  await assert.rejects(
    chatInbox.updateConversation(SHOP_A, thread.conversation._id, { assigned_to: String(stranger) }, STAFF),
    (e) => e.status === 400,
  );
});

test("staff are alerted at handover and on every later message, not before", async (t) => {
  const alerts = t.mock.method(notificationService, "notifyChat", async () => {});
  const { token } = await handedOver(SHOP_A);
  assert.deepEqual(alerts.mock.calls.map((c) => c.arguments[2].title), ["New chat"]);

  await chatVisitor.postVisitorMessage(SHOP_A, token, { body: "Is it in stock?" });
  const [tenantId, , alert] = alerts.mock.calls.at(-1).arguments;
  assert.equal(String(tenantId), String(SHOP_A));
  assert.equal(alert.title, "Message from Jo");
  assert.equal(alert.message, "Is it in stock?");
});

const HOUR = 60 * 60 * 1000;

/** Moves a thread's last real message back by some hours. */
const idleFor = (id, hours) =>
  Conversation.updateOne({ _id: id }, { $set: { last_activity_at: new Date(Date.now() - hours * HOUR) } });

test("the sweep closes threads idle past the window and leaves fresh ones", async () => {
  const idle = (await handedOver(SHOP_A)).thread.conversation._id;
  const fresh = (await handedOver(SHOP_A)).thread.conversation._id;
  await idleFor(idle, 49);
  await idleFor(fresh, 47);

  await chatInactivity.sweepInactiveConversations();
  const [closed, open] = await Promise.all([Conversation.findById(idle).lean(), Conversation.findById(fresh).lean()]);
  assert.equal(closed.status, CONVERSATION_STATUS.CLOSED);
  assert.equal(closed.close_reason, CLOSE_REASON.INACTIVE);
  assert.notEqual(open.status, CONVERSATION_STATUS.CLOSED);

  const { messages } = await chatInbox.getConversation(SHOP_A, idle);
  assert.equal(messages.at(-1).body, CHAT_SYSTEM_LINE.CLOSED_INACTIVE);
});

test("bot and system lines don't reset the idle timer, staff replies do", async (t) => {
  t.mock.method(emailService, "sendChatReply", async () => true);
  const { thread } = await handedOver(SHOP_A);
  const id = thread.conversation._id;
  await idleFor(id, 49);
  const before = (await Conversation.findById(id).lean()).last_activity_at;
  await appendMessages(await Conversation.findById(id).lean(), [{ sender: MESSAGE_SENDER.SYSTEM, body: "note" }]);
  assert.equal((await Conversation.findById(id).lean()).last_activity_at.getTime(), before.getTime());

  await chatInbox.postStaffMessage(SHOP_A, id, STAFF, { body: "Still here?" });
  await chatInactivity.sweepInactiveConversations();
  assert.notEqual((await Conversation.findById(id).lean()).status, CONVERSATION_STATUS.CLOSED);
});

test("staff can filter inactive threads and the customer can reopen one", async (t) => {
  const alerts = t.mock.method(notificationService, "notifyChat", async () => {});
  const { token, thread } = await handedOver(SHOP_A, "idle@example.com");
  const id = thread.conversation._id;
  await idleFor(id, 72);
  await chatInactivity.sweepInactiveConversations();

  const inactive = await chatInbox.listConversations(SHOP_A, STAFF._id, { status: "inactive", search: "idle@example.com" });
  assert.ok(inactive.items.some((c) => String(c._id) === String(id)));
  const seen = await chatVisitor.getVisitorThread(SHOP_A, token);
  assert.equal(seen.conversation.close_reason, CLOSE_REASON.INACTIVE);

  const calls = alerts.mock.callCount();
  const reopened = await chatVisitor.reopenConversation(SHOP_A, token);
  assert.equal(reopened.conversation.status, CONVERSATION_STATUS.OPEN);
  assert.equal(reopened.conversation.close_reason, null);
  assert.ok(reopened.messages.some((m) => m.body === "Brake pads for a 2015 Hilux"));
  assert.equal(reopened.messages.at(-1).body, CHAT_SYSTEM_LINE.REOPENED);
  assert.equal(alerts.mock.callCount(), calls + 1);

  await assert.rejects(chatVisitor.reopenConversation(SHOP_B, token), (e) => e.status === 401);
});
