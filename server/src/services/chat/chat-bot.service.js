// services/chat/chat-bot.service.js
// The greeter: picks a topic, collects contact details, hands to staff.

const { CHAT_TOPIC, CHAT_TOPIC_LABEL, BOT_STEP, CONVERSATION_STATUS } = require("../../constants/chat.constants");

const CONTACT_PROMPT = "contact_form";

const TOPIC_OPTIONS = Object.values(CHAT_TOPIC).map((value) => ({ value, label: CHAT_TOPIC_LABEL[value] }));

// First match wins, so the narrower order/stock words go before parts.
const TOPIC_KEYWORDS = [
  [CHAT_TOPIC.ORDER, /\b(order|delivery|deliver|shipping|shipped|tracking|refund|return|invoice|parcel)\b/i],
  [CHAT_TOPIC.STOCK, /\b(stock|available|availability|in store|pick ?up|when.*back)\b/i],
  [CHAT_TOPIC.PRODUCT, /\b(part|fit|fits|suit|vin|rego|engine|brake|filter|model|make|year)\b/i],
];

const DETAIL_QUESTION = {
  [CHAT_TOPIC.PRODUCT]: "Which vehicle is it for (make, model, year) and what part do you need?",
  [CHAT_TOPIC.ORDER]: "What's your order number, and how can we help with it?",
  [CHAT_TOPIC.STOCK]: "Which part or product are you checking on?",
  [CHAT_TOPIC.GENERAL]: "What can we help you with?",
};

const inferTopic = (text) => TOPIC_KEYWORDS.find(([, re]) => re.test(text))?.[0] ?? null;

const bot = (body, extra = {}) => ({ body, ...extra });

const contactAsk = () =>
  bot("So we can follow up if we get cut off, what are your name, email and phone?", { prompt: CONTACT_PROMPT });

/** Ends the script: staff take over, with an offline note when closed. */
function handoff({ online, offlineMessage, hasEmail }) {
  const body = online
    ? "Thanks! A team member will be with you shortly."
    : `${offlineMessage}${hasEmail ? "" : " Please leave your email so we can reply."}`;
  return { patch: { bot_step: BOT_STEP.HANDOFF, status: CONVERSATION_STATUS.OPEN }, messages: [bot(body)], handoff: true };
}

const withPatch = (turn, patch) => ({ ...turn, patch: { ...turn.patch, ...patch } });

/** Opening lines: the greeting and the topic quick replies. */
function start({ greeting }) {
  return [bot(greeting), bot("What can we help you with today?", { options: TOPIC_OPTIONS })];
}

/** Next bot turn after visitor input; `ctx` has { online, offlineMessage }. */
function reply(conversation, { text = "", topic = null }, ctx) {
  const hasEmail = Boolean(conversation.customer?.email);
  switch (conversation.bot_step) {
    case BOT_STEP.TOPIC: {
      const chosen = topic ?? inferTopic(text) ?? CHAT_TOPIC.GENERAL;
      // A typed question already is the details, so don't ask for them again.
      const detailsGiven = !topic && Boolean(text);
      if (!hasEmail) {
        return { patch: { topic: chosen, details_given: detailsGiven, bot_step: BOT_STEP.CONTACT }, messages: [contactAsk()] };
      }
      if (detailsGiven) return withPatch(handoff({ ...ctx, hasEmail }), { topic: chosen, details_given: true });
      return { patch: { topic: chosen, bot_step: BOT_STEP.DETAILS }, messages: [bot(DETAIL_QUESTION[chosen])] };
    }
    case BOT_STEP.CONTACT:
      if (conversation.details_given || text) return handoff({ ...ctx, hasEmail });
      return {
        patch: { bot_step: BOT_STEP.DETAILS },
        messages: [bot(DETAIL_QUESTION[conversation.topic ?? CHAT_TOPIC.GENERAL])],
      };
    case BOT_STEP.DETAILS:
      return handoff({ ...ctx, hasEmail });
    default:
      return { patch: {}, messages: [] };
  }
}


module.exports = { start, reply, inferTopic, CONTACT_PROMPT, TOPIC_OPTIONS };
