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
const membershipService = require("../membership.service");
const websocketService = require("../websocket.service");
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
  CHAT_ROOM,
  CHAT_EVENT,
} = require("../../constants/chat.constants");

const SHOP_A = fixtureId();
const SHOP_B = fixtureId();
const STAFF = { _id: new mongoose.Types.ObjectId(), first_name: "Sam", last_name: "Lee" };
const ADMIN = { user: STAFF, viewAll: true };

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
  const fromB = await chatInbox.listConversations(SHOP_B, ADMIN, { search: "iso@example.com" });
  assert.equal(fromB.total, 0);
  await assert.rejects(chatInbox.getConversation(SHOP_B, id, ADMIN), (e) => e.status === 404);
  await assert.rejects(chatInbox.postStaffMessage(SHOP_B, id, ADMIN, { body: "hi" }), (e) => e.status === 404);
  const fromA = await chatInbox.listConversations(SHOP_A, ADMIN, { search: "Hilux" });
  assert.ok(fromA.items.some((c) => String(c._id) === String(id)));
});

test("a staff reply claims the thread and emails an away customer once", async (t) => {
  const sent = t.mock.method(emailService, "sendChatReply", async () => true);
  const { token, thread } = await handedOver(SHOP_A, "away@example.com");
  const id = thread.conversation._id;
  assert.equal((await chatInbox.unreadCount(SHOP_A, ADMIN)).count > 0, true);

  const r1 = await chatInbox.postStaffMessage(SHOP_A, id, ADMIN, { body: "We have them in stock." });
  await chatInbox.postStaffMessage(SHOP_A, id, ADMIN, { body: "Want me to hold a set?" });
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
  const closed = await chatInbox.updateConversation(SHOP_A, id, { status: CONVERSATION_STATUS.CLOSED }, ADMIN);
  assert.equal(closed.conversation.status, CONVERSATION_STATUS.CLOSED);
  assert.equal(closed.messages.at(-1).sender, MESSAGE_SENDER.SYSTEM);

  const again = await chatVisitor.postVisitorMessage(SHOP_A, token, { body: "One more thing" });
  assert.equal(again.conversation.status, CONVERSATION_STATUS.OPEN);
});

test("only teammates who can see Messages can be assigned", async () => {
  const { thread } = await handedOver(SHOP_A);
  const stranger = new mongoose.Types.ObjectId();
  await assert.rejects(
    chatInbox.updateConversation(SHOP_A, thread.conversation._id, { assigned_to: String(stranger) }, ADMIN),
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

  const { messages } = await chatInbox.getConversation(SHOP_A, idle, ADMIN);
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

  await chatInbox.postStaffMessage(SHOP_A, id, ADMIN, { body: "Still here?" });
  await chatInactivity.sweepInactiveConversations();
  assert.notEqual((await Conversation.findById(id).lean()).status, CONVERSATION_STATUS.CLOSED);
});

test("staff can filter inactive threads and the customer can reopen one", async (t) => {
  const alerts = t.mock.method(notificationService, "notifyChat", async () => {});
  const { token, thread } = await handedOver(SHOP_A, "idle@example.com");
  const id = thread.conversation._id;
  await idleFor(id, 72);
  await chatInactivity.sweepInactiveConversations();

  const inactive = await chatInbox.listConversations(SHOP_A, ADMIN, { status: "inactive", search: "idle@example.com" });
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

const person = (first_name) => ({ _id: new mongoose.Types.ObjectId(), first_name, last_name: "T", email: `${first_name}@example.com` });

test("a note goes to the new owner and never to the customer", async (t) => {
  const kim = person("Kim");
  t.mock.method(membershipService, "listUsersWithPermission", async () => [kim]);
  const alerts = t.mock.method(notificationService, "notifyChat", async () => {});
  const emitted = t.mock.method(websocketService, "emitToRoom", () => {});
  const { token, thread } = await handedOver(SHOP_A);
  const id = thread.conversation._id;
  const before = await Conversation.findById(id).lean();

  const after = await chatInbox.updateConversation(SHOP_A, id, { assigned_to: String(kim._id), note: "VIP, be quick" }, ADMIN);
  const line = after.messages.at(-1);
  assert.equal(line.sender, MESSAGE_SENDER.NOTE);
  assert.equal(line.note_for, "Kim T");
  const alert = alerts.mock.calls.at(-1).arguments;
  assert.deepEqual(alert[1].map(String), [String(kim._id)]);
  assert.match(alert[2].message, /VIP, be quick/);

  await chatInbox.addNote(SHOP_A, id, ADMIN, { body: "Second note" });
  const seen = await chatVisitor.getVisitorThread(SHOP_A, token);
  assert.ok(!seen.messages.some((m) => /VIP|Second note/.test(m.body)));
  const toVisitor = emitted.mock.calls.filter((c) => c.arguments[0] === CHAT_ROOM.conversation(id));
  assert.ok(!/VIP|Second note/.test(JSON.stringify(toVisitor.map((c) => c.arguments[2]))));
  const stored = await Conversation.findById(id).lean();
  assert.equal(stored.last_message_preview, before.last_message_preview);
  assert.equal(stored.unread_by_visitor, before.unread_by_visitor);
});

test("without view_all, a teammate's chat is out of reach everywhere", async (t) => {
  const [kim, lee] = [person("Kim"), person("Lee")];
  t.mock.method(membershipService, "listUsersWithPermission", async () => [kim, lee]);
  t.mock.method(emailService, "sendChatReply", async () => true);
  const emitted = t.mock.method(websocketService, "emitToRoom", () => {});
  const LEE = { user: lee, viewAll: false };
  const email = `seen-${kim._id}@example.com`;
  const { thread } = await handedOver(SHOP_A, email);
  const mine = (await handedOver(SHOP_A, email)).thread.conversation._id;
  const id = thread.conversation._id;
  const listed = async (extra) => (await chatInbox.listConversations(SHOP_A, LEE, { status: "all", search: email, ...extra })).total;

  assert.equal(await listed(), 2);
  await chatInbox.updateConversation(SHOP_A, id, { assigned_to: String(kim._id) }, LEE);
  const moved = emitted.mock.calls.find((c) => c.arguments[1] === CHAT_EVENT.MOVED);
  assert.equal(moved.arguments[0], CHAT_ROOM.staffUnassigned(SHOP_A));

  assert.equal(await listed(), 1);
  assert.equal(await listed({ assigned: String(kim._id) }), 0);
  const denied = (e) => e.status === 403;
  await assert.rejects(chatInbox.getConversation(SHOP_A, id, LEE), denied);
  await assert.rejects(chatInbox.postStaffMessage(SHOP_A, id, LEE, { body: "hi" }), denied);
  await assert.rejects(chatInbox.addNote(SHOP_A, id, LEE, { body: "hi" }), denied);
  await assert.rejects(chatInbox.updateConversation(SHOP_A, id, { status: "closed" }, LEE), denied);
  await assert.rejects(chatInbox.markReadByStaff(SHOP_A, id, LEE), denied);
  assert.equal((await chatInbox.listPreviousConversations(SHOP_A, mine, LEE)).length, 0);
  assert.equal((await chatInbox.listPreviousConversations(SHOP_A, mine, ADMIN)).length, 1);

  emitted.mock.resetCalls();
  await chatInbox.postStaffMessage(SHOP_A, id, ADMIN, { body: "Private reply" });
  const rooms = emitted.mock.calls.flatMap((c) => c.arguments[0]);
  assert.ok(!rooms.includes(CHAT_ROOM.staffMember(SHOP_A, lee._id)));
  assert.ok(!rooms.includes(CHAT_ROOM.staffUnassigned(SHOP_A)));
  assert.ok(rooms.includes(CHAT_ROOM.staffMember(SHOP_A, kim._id)));
});

test("history filters closed chats by how and when they closed", async () => {
  const email = `hist-${new mongoose.Types.ObjectId()}@example.com`;
  const { thread } = await handedOver(SHOP_A, email);
  await chatInbox.updateConversation(SHOP_A, thread.conversation._id, { status: "closed" }, ADMIN);
  const count = async (q) => (await chatInbox.listConversations(SHOP_A, ADMIN, { search: email, ...q })).total;
  const hour = 60 * 60 * 1000;
  const [past, future] = [new Date(Date.now() - hour), new Date(Date.now() + hour)];
  assert.equal(await count({ status: "manual", from: past, to: future }), 1);
  assert.equal(await count({ status: "manual", to: past }), 0);
  assert.equal(await count({ status: "inactive" }), 0);
});
