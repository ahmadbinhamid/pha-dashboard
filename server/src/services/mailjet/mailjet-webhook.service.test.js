// services/mailjet/mailjet-webhook.service.test.js
// Events count once, suppress bad addresses, and never cross tenants.

const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("crypto");
const mongoose = require("mongoose");
const config = require("../../config");
const { fixtureId } = require("../../testUtils/fixtureTenants");
const MailjetConnection = require("../../models/MailjetConnection");
const CampaignRun = require("../../models/CampaignRun");
const CampaignMessage = require("../../models/CampaignMessage");
const Contact = require("../../models/Contact");
const contactService = require("../campaign/contact.service");
const { processWebhook } = require("./mailjet-webhook.service");

const TENANT = fixtureId();
const OTHER = fixtureId();
const TOKEN = crypto.randomBytes(24).toString("hex");
const OTHER_TOKEN = crypto.randomBytes(24).toString("hex");

let run;
let message;

const connection = (tenantId, token) => ({
  tenant_id: tenantId,
  api_key: "a".repeat(32),
  secret_key_ct: "x",
  webhook_token: token,
});

const event = (type, extra = {}) => ({ event: type, time: 1760000000, CustomID: `cm:${message._id}`, email: "jo@example.com", ...extra });
const runCounters = async () => CampaignRun.findById(run._id).lean();

test.before(async () => {
  await mongoose.connect(config.mongoUri);
  await MailjetConnection.create([connection(TENANT, TOKEN), connection(OTHER, OTHER_TOKEN)]);
  await contactService.importContacts(TENANT, [{ email: "jo@example.com" }, { email: "spam@example.com" }]);
  const contact = await Contact.findOne({ tenant_id: TENANT, email: "jo@example.com" }).lean();
  run = await CampaignRun.create({ tenant_id: TENANT, campaign_id: fixtureId(), subject: "s", body_html: "<p>b</p>", transport: "mailjet" });
  message = await CampaignMessage.create({
    tenant_id: TENANT,
    run_id: run._id,
    campaign_id: run.campaign_id,
    contact_id: contact._id,
    email: contact.email,
    status: "sent",
  });
});
test.after(() => mongoose.disconnect());

test("an unknown token is ignored", async () => {
  assert.equal(await processWebhook("0".repeat(48), [event("open")]), false);
});

test("repeat opens and redelivered events count once", async () => {
  await processWebhook(TOKEN, [event("sent"), event("open"), event("open")]);
  await processWebhook(TOKEN, event("open"));
  await processWebhook(TOKEN, [event("click", { url: "https://shop.example" })]);
  const counters = await runCounters();
  assert.equal(counters.delivered, 1);
  assert.equal(counters.opened, 1);
  assert.equal(counters.clicked, 1);
});

test("another tenant's token can't move this tenant's run", async () => {
  await processWebhook(OTHER_TOKEN, [event("bounce", { hard_bounce: true })]);
  assert.equal((await runCounters()).bounced, 0);
  const jo = await Contact.findOne({ tenant_id: TENANT, email: "jo@example.com" }).lean();
  assert.equal(jo.status, "subscribed");
});

test("a hard bounce stops future campaigns to that address", async () => {
  await processWebhook(TOKEN, [event("bounce", { hard_bounce: true, error: "user unknown" })]);
  assert.equal((await runCounters()).bounced, 1);
  const jo = await Contact.findOne({ tenant_id: TENANT, email: "jo@example.com" }).lean();
  assert.equal(jo.status, "bounced");
});

test("a spam complaint unsubscribes, even without a campaign id", async () => {
  await processWebhook(TOKEN, [{ event: "spam", email: "spam@example.com", CustomID: "fu:abc" }]);
  const contact = await Contact.findOne({ tenant_id: TENANT, email: "spam@example.com" }).lean();
  assert.equal(contact.status, "unsubscribed");
});
