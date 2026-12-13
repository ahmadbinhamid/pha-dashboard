// services/campaign/automation.service.js
// Abandoned cart, welcome and win-back: setup, the sweep and each send.

const { pickDefined } = require("../../utils/pickDefined");
const { toObjectId } = require("../../utils/objectId");
const { httpError } = require("../../utils/http/httpError");
const { isBlankHtml } = require("../../utils/emailHtml");
const { logger } = require("../../loaders/logging");
const { inBatches, insertNewDocs } = require("../../utils/mongoBatch");
const CampaignAutomation = require("../../models/CampaignAutomation");
const AutomationSend = require("../../models/AutomationSend");
const { renderDesignForTenant, designLayout, storefrontUrlFor } = require("./email-design.service");
const { deliverToContact, renderPreview } = require("./campaign-delivery.service");
const { cursorNewSubscribers, findSubscribedIdsByEmail } = require("./contact.service");
const { cursorDueCheckouts, findCheckout, cartProductItems } = require("./checkout-recovery.service");
const { cursorLapsedCustomers, hasPurchasedSince } = require("./automation-audience.service");
const { enqueueAutomationSends } = require("../../queues/campaign.queue");
const { inactiveTenantIds } = require("../tenant.service");
const { CONTACT_SOURCE, DELIVERY_RESULT, DESIGN_BLOCK } = require("../../constants/campaign.constants");
const { CUSTOM_ID_PREFIX } = require("../../constants/mailjet.constants");
const {
  AUTOMATION_KIND,
  AUTOMATION_DELAY,
  AUTOMATION_SEND_STATUS,
  AUTOMATION_SWEEP_BATCH,
  CART_LINK_PATH,
} = require("../../constants/automation.constants");

const HOUR_MS = 3_600_000;
const EDITABLE_FIELDS = ["delay", "subject", "preheader", "design"];
const EMPTY_COUNTS = Object.freeze({ queued: 0, sent: 0, failed: 0, skipped: 0 });
const SAMPLE_CART = Object.freeze([
  { title: "Ceramic brake pads (front)", image: "", url: CART_LINK_PATH, price_label: "$89.95" },
  { title: "Brake rotor 300mm × 2", image: "", url: CART_LINK_PATH, price_label: "$149.00" },
]);

const KINDS = Object.values(AUTOMATION_KIND);
const delayMs = (kind, delay) => delay * (AUTOMATION_DELAY[kind].unit === "days" ? 24 : 1) * HOUR_MS;

function assertKind(kind) {
  if (!KINDS.includes(kind)) throw httpError("Automation not found", 404);
}

function assertDelay(kind, delay) {
  const { min, max, unit } = AUTOMATION_DELAY[kind];
  if (!Number.isInteger(delay) || delay < min || delay > max) throw httpError(`Wait between ${min} and ${max} ${unit}`, 422);
}

function assertSendable(automation) {
  if (!automation.subject?.trim()) throw httpError("Add a subject line before switching it on", 422);
  if (isBlankHtml(automation.body_html)) throw httpError("Design the email before switching it on", 422);
}

/** Sent / failed / skipped counts per automation, one aggregate. */
async function sendCounts(tenantId, kind) {
  const rows = await AutomationSend.aggregate([
    { $match: { tenant_id: toObjectId(tenantId), ...(kind && { kind }) } },
    { $group: { _id: { k: "$kind", s: "$status" }, n: { $sum: 1 } } },
  ]);
  const byKind = new Map();
  for (const { _id, n } of rows) byKind.set(_id.k, { ...(byKind.get(_id.k) ?? EMPTY_COUNTS), [_id.s]: n });
  return byKind;
}

/** A kind nobody has set up yet reads as off with the default wait. */
const unsaved = (kind) => ({
  kind,
  delay: AUTOMATION_DELAY[kind].default,
  subject: "",
  preheader: "",
  design: null,
  enabled: false,
  enabled_at: null,
  configured: false,
});

// `configured`: has a rendered email, so it can be switched on.
const hasBody = { $gt: [{ $strLenCP: { $ifNull: ["$body_html", ""] } }, 0] };

async function listAutomations(tenantId) {
  const [saved, counts] = await Promise.all([
    CampaignAutomation.aggregate([
      { $match: { tenant_id: toObjectId(tenantId) } },
      { $addFields: { configured: hasBody } },
      { $unset: ["design", "body_html"] },
    ]),
    sendCounts(tenantId),
  ]);
  const byKind = new Map(saved.map((a) => [a.kind, a]));
  return KINDS.map((kind) => ({ ...(byKind.get(kind) ?? unsaved(kind)), sends: counts.get(kind) ?? EMPTY_COUNTS }));
}

async function getAutomation(tenantId, kind) {
  assertKind(kind);
  const [saved, counts] = await Promise.all([
    CampaignAutomation.findOne({ tenant_id: tenantId, kind }).lean(),
    sendCounts(tenantId, kind),
  ]);
  if (!saved) return { ...unsaved(kind), sends: counts.get(kind) ?? EMPTY_COUNTS };
  const { body_html: body, ...rest } = saved;
  return { ...rest, configured: !isBlankHtml(body), sends: counts.get(kind) ?? EMPTY_COUNTS };
}

async function updateAutomation(tenantId, kind, patch) {
  assertKind(kind);
  const $set = pickDefined(patch, EDITABLE_FIELDS);
  if ($set.delay !== undefined) assertDelay(kind, $set.delay);
  if ($set.design) $set.body_html = await renderDesignForTenant(tenantId, $set.design);
  const current = await CampaignAutomation.findOne({ tenant_id: tenantId, kind }).lean();
  if (current?.enabled) assertSendable({ ...current, ...$set });
  const $setOnInsert = $set.delay === undefined ? { delay: AUTOMATION_DELAY[kind].default } : {};
  await CampaignAutomation.updateOne({ tenant_id: tenantId, kind }, { $set, $setOnInsert }, { upsert: true });
  return getAutomation(tenantId, kind);
}

/** Switching on starts the clock: only carts and signups from now count. */
async function setAutomationEnabled(tenantId, kind, enabled) {
  assertKind(kind);
  const current = await CampaignAutomation.findOne({ tenant_id: tenantId, kind }).lean();
  if (enabled) assertSendable(current ?? {});
  if (!current) return getAutomation(tenantId, kind);
  const $set = enabled ? { enabled: true, ...(!current.enabled && { enabled_at: new Date() }) } : { enabled: false };
  await CampaignAutomation.updateOne({ _id: current._id }, { $set });
  return getAutomation(tenantId, kind);
}

// ── content ──

/** Each products block shows the cart; each /cart link opens the cart. */
function withCart(design, items, cartUrl) {
  const swap = (block) => {
    const p = block.props ?? {};
    if (block.type === DESIGN_BLOCK.PRODUCTS) return { ...block, props: { ...p, items } };
    if (block.type === DESIGN_BLOCK.BUTTON && p.url === CART_LINK_PATH) return { ...block, props: { ...p, url: cartUrl } };
    if (block.type === DESIGN_BLOCK.IMAGE && p.link_url === CART_LINK_PATH) return { ...block, props: { ...p, link_url: cartUrl } };
    if (block.type === DESIGN_BLOCK.COLUMNS) {
      const columns = (p.columns ?? []).map((c) => ({ ...c, blocks: (c.blocks ?? []).map(swap) }));
      return { ...block, props: { ...p, columns } };
    }
    return block;
  };
  return { ...design, blocks: (design?.blocks ?? []).map(swap) };
}

async function cartBody(tenantId, design, checkout) {
  const items = checkout ? await cartProductItems(checkout) : SAMPLE_CART;
  const origin = await storefrontUrlFor(tenantId);
  const cartUrl = checkout ? `${origin}/cart/restore/${checkout.token}` : `${origin}${CART_LINK_PATH}`;
  return renderDesignForTenant(tenantId, withCart(design, items, cartUrl));
}

/** What deliverToContact sends; cart emails are drawn per shopper. */
async function sendContent(automation, checkout) {
  const body_html =
    automation.kind === AUTOMATION_KIND.ABANDONED_CART
      ? await cartBody(automation.tenant_id, automation.design, checkout)
      : automation.body_html;
  return {
    tenant_id: automation.tenant_id,
    subject: automation.subject,
    preheader: automation.preheader,
    body_html,
    layout: designLayout(automation.design),
  };
}

/** Unsaved editor content with sample merge values and a sample cart. */
async function previewAutomation(tenantId, kind, { design, subject, preheader }) {
  assertKind(kind);
  // Cart emails are drawn in sendContent, so skip a wasted first render.
  const isCart = kind === AUTOMATION_KIND.ABANDONED_CART;
  const body_html = isCart ? "" : await renderDesignForTenant(tenantId, design);
  const automation = { tenant_id: tenantId, kind, design, subject, preheader, body_html };
  const { subject: s, html } = await renderPreview(await sendContent(automation, null));
  return { subject: s, html };
}

// ── sweep ──

/** Trigger-time window for one automation: due now, not too stale. */
function dueWindow(automation, now) {
  const { kind, delay } = automation;
  const before = new Date(now - delayMs(kind, delay));
  const oldest = new Date(before - AUTOMATION_DELAY[kind].late_hours * HOUR_MS);
  // Win-back looks at past orders, so switch-on time doesn't gate it.
  const gate = kind !== AUTOMATION_KIND.WIN_BACK && automation.enabled_at > oldest;
  return { since: gate ? automation.enabled_at : oldest, before };
}

const cartKey = (checkout) => `cart:${checkout._id}:${new Date(checkout.activity_at).getTime()}`;

/** Who's due, as { key, email, checkout_id }, streamed per kind. */
async function* candidates(automation, window) {
  const tenantId = automation.tenant_id;
  if (automation.kind === AUTOMATION_KIND.ABANDONED_CART) {
    for await (const c of cursorDueCheckouts(tenantId, window)) yield { key: cartKey(c), email: c.email, checkout_id: c._id };
  } else if (automation.kind === AUTOMATION_KIND.WELCOME) {
    const cursor = cursorNewSubscribers(tenantId, { ...window, source: CONTACT_SOURCE.NEWSLETTER });
    for await (const c of cursor) yield { key: `contact:${c._id}`, email: c.email };
  } else {
    for await (const r of cursorLapsedCustomers(tenantId, window)) yield { key: `order:${r.last_order_id}`, email: r._id };
  }
}

/** Records sends for a batch of candidates; returns the ids to email. */
async function recordBatch(automation, rows) {
  const keys = rows.map((r) => r.key);
  const already = await AutomationSend.find({ automation_id: automation._id, key: { $in: keys } }).select("key").lean();
  const done = new Set(already.map((s) => s.key));
  const fresh = rows.filter((r) => !done.has(r.key));
  // Only subscribed contacts: a purchase alone isn't marketing consent.
  const contacts = await findSubscribedIdsByEmail(automation.tenant_id, [...new Set(fresh.map((r) => r.email))]);
  const docs = fresh
    .filter((r) => contacts.has(r.email))
    .map((r) => ({
      tenant_id: automation.tenant_id,
      automation_id: automation._id,
      kind: automation.kind,
      key: r.key,
      contact_id: contacts.get(r.email),
      checkout_id: r.checkout_id ?? null,
    }));
  return (await insertNewDocs(AutomationSend, docs)).map((d) => d._id);
}

/** Queues due emails for one automation; returns how many were queued. */
async function sweepAutomation(automation, now = new Date()) {
  let queued = 0;
  for await (const rows of inBatches(candidates(automation, dueWindow(automation, now)), AUTOMATION_SWEEP_BATCH)) {
    const ids = await recordBatch(automation, rows);
    if (ids.length) await enqueueAutomationSends(ids);
    queued += ids.length;
  }
  return queued;
}

/** Queues every due automation email across all tenants. */
async function sweepAutomations(now = new Date()) {
  const inactive = await inactiveTenantIds();
  const automations = await CampaignAutomation.find({ enabled: true, tenant_id: { $nin: inactive } }).lean();
  let queued = 0;
  for (const automation of automations) {
    try {
      queued += await sweepAutomation(automation, now);
    } catch (err) {
      logger.error("[automation] sweep failed", { automationId: String(automation._id), error: err.message });
    }
  }
  return { automations: automations.length, queued };
}

// ── delivery ──

const markSend = (id, status, extra = {}) => AutomationSend.updateOne({ _id: id }, { $set: { status, ...extra } });

/** A cart email is stale once the cart changed or was bought. */
async function cartStillAbandoned(send) {
  const checkout = await findCheckout(send.checkout_id);
  if (!checkout || cartKey(checkout) !== send.key) return null;
  return (await hasPurchasedSince(send.tenant_id, checkout.email, checkout.activity_at)) ? null : checkout;
}

/** Bull processor: skips sends that stopped making sense since queueing. */
async function processAutomationSendJob(job) {
  const send = await AutomationSend.findById(job.data.sendId).lean();
  if (!send || send.status !== AUTOMATION_SEND_STATUS.QUEUED) return "skipped";
  const automation = await CampaignAutomation.findById(send.automation_id).lean();
  const isCart = send.kind === AUTOMATION_KIND.ABANDONED_CART;
  const checkout = isCart && automation?.enabled ? await cartStillAbandoned(send) : null;
  if (!automation?.enabled || (isCart && !checkout)) {
    await markSend(send._id, AUTOMATION_SEND_STATUS.SKIPPED);
    return "skipped";
  }
  const content = await sendContent(automation, checkout);
  const { result, permanent } = await deliverToContact(content, send.contact_id, {
    marketing: true,
    customId: `${CUSTOM_ID_PREFIX.AUTOMATION}:${send._id}`,
  });
  if (result === DELIVERY_RESULT.SKIPPED) {
    await markSend(send._id, AUTOMATION_SEND_STATUS.SKIPPED);
    return "skipped";
  }
  const ok = result === DELIVERY_RESULT.SENT;
  const finalAttempt = job.attemptsMade + 1 >= (job.opts.attempts ?? 1);
  if (!ok && !permanent && !finalAttempt) throw new Error("Automation send failed, retrying");
  await markSend(send._id, ok ? AUTOMATION_SEND_STATUS.SENT : AUTOMATION_SEND_STATUS.FAILED, ok ? { sent_at: new Date() } : { error: "Send failed" });
  return ok ? "sent" : "failed";
}

module.exports = {
  listAutomations,
  getAutomation,
  updateAutomation,
  setAutomationEnabled,
  previewAutomation,
  sweepAutomation,
  sweepAutomations,
  processAutomationSendJob,
  withCart,
};
