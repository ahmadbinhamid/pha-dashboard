// services/chat/chat-bot.service.test.js
// The greeter's script: topic, contact, details, then hand to staff.

const test = require("node:test");
const assert = require("node:assert/strict");
const chatBot = require("./chat-bot.service");
const { BOT_STEP, CHAT_TOPIC, CONVERSATION_STATUS } = require("../../constants/chat.constants");

const ONLINE = { online: true, offlineMessage: "We're closed." };
const conv = (over = {}) => ({ bot_step: BOT_STEP.TOPIC, customer: { email: "" }, details_given: false, ...over });

test("opens with the greeting and every topic as a quick reply", () => {
  const [greet, ask] = chatBot.start({ greeting: "Hi from Parts Hub" });
  assert.equal(greet.body, "Hi from Parts Hub");
  assert.deepEqual(ask.options.map((o) => o.value), Object.values(CHAT_TOPIC));
});

test("a picked topic asks contact, then details, then hands over", () => {
  const t1 = chatBot.reply(conv(), { topic: CHAT_TOPIC.ORDER }, ONLINE);
  assert.equal(t1.patch.bot_step, BOT_STEP.CONTACT);
  assert.equal(t1.messages[0].prompt, chatBot.CONTACT_PROMPT);

  const t2 = chatBot.reply(conv({ ...t1.patch, customer: { email: "a@b.co" } }), {}, ONLINE);
  assert.equal(t2.patch.bot_step, BOT_STEP.DETAILS);
  assert.match(t2.messages[0].body, /order number/);

  const t3 = chatBot.reply(conv({ ...t1.patch, ...t2.patch }), { text: "#1042 late" }, ONLINE);
  assert.equal(t3.handoff, true);
  assert.equal(t3.patch.status, CONVERSATION_STATUS.OPEN);
  assert.match(t3.messages[0].body, /team member/);
});

test("a typed question counts as the details, so contact leads to handoff", () => {
  const t1 = chatBot.reply(conv(), { text: "Do you have brake pads for a 2015 Hilux?" }, ONLINE);
  assert.equal(t1.patch.topic, CHAT_TOPIC.PRODUCT);
  assert.equal(t1.patch.details_given, true);
  const t2 = chatBot.reply(conv(t1.patch), {}, ONLINE);
  assert.equal(t2.handoff, true);
});

test("with an email already known, a typed question hands over at once", () => {
  const t = chatBot.reply(conv({ customer: { email: "a@b.co" } }), { text: "where is my parcel" }, ONLINE);
  assert.equal(t.handoff, true);
  assert.equal(t.patch.topic, CHAT_TOPIC.ORDER);
});

test("offline handoff gives the offline note and asks for an email if missing", () => {
  const off = { online: false, offlineMessage: "We're closed." };
  const t = chatBot.reply(conv({ bot_step: BOT_STEP.DETAILS }), { text: "hi" }, off);
  assert.match(t.messages[0].body, /^We're closed\. Please leave your email/);
});

test("free text infers order and stock before parts", () => {
  assert.equal(chatBot.inferTopic("when will my order part arrive"), CHAT_TOPIC.ORDER);
  assert.equal(chatBot.inferTopic("is this filter in stock"), CHAT_TOPIC.STOCK);
  assert.equal(chatBot.inferTopic("hello"), null);
});
