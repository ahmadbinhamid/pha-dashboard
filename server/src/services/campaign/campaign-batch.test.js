// services/campaign/campaign-batch.test.js
// A Mailjet batch job: tags each message, counts once, completes the run.

const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("crypto");
const mongoose = require("mongoose");
const config = require("../../config");
const { fixtureId } = require("../../testUtils/fixtureTenants");
const { encrypt, packCiphertext } = require("../../utils/crypto/tokenCipher");
const MailjetConnection = require("../../models/MailjetConnection");
const CampaignRun = require("../../models/CampaignRun");
const CampaignMessage = require("../../models/CampaignMessage");
const Contact = require("../../models/Contact");
const mailjetApi = require("../mailjet/mailjet.api.service");
const contactService = require("./contact.service");
const campaignService = require("./campaign.service");

const TENANT = fixtureId();
const job = (data, attemptsMade = 0) => ({ data, attemptsMade, opts: { attempts: 4 } });

let run;
let contactIds;

test.before(async () => {
  await mongoose.connect(config.mongoUri);
  await MailjetConnection.create({
    tenant_id: TENANT,
    api_key: "a".repeat(32),
    secret_key_ct: packCiphertext(encrypt("b".repeat(32))),
    sender_email: "news@shop.example",
    sender_status: "active",
    webhook_token: crypto.randomBytes(24).toString("hex"),
  });
  const emails = ["one@example.com", "two@example.com", "gone@example.com"];
  await contactService.importContacts(TENANT, emails.map((email) => ({ email })));
  await contactService.optOutEmail(TENANT, "gone@example.com");
  contactIds = (await Contact.find({ tenant_id: TENANT }).sort({ email: -1 }).lean()).map((c) => String(c._id));
  run = await CampaignRun.create({
    tenant_id: TENANT,
    campaign_id: fixtureId(),
    subject: "Hi {{first_name}}",
    body_html: "<p>Sale</p>",
    status: "sending",
    transport: "mailjet",
    provider_campaign: "pm-test",
    total: 3,
    fanout_done: true,
  });
});
test.after(() => mongoose.disconnect());

test("one call sends the batch; the unsubscribed contact is skipped", async (t) => {
  let messages;
  t.mock.method(mailjetApi, "sendMessages", async (_creds, batch) => {
    messages = batch;
    return batch.map((_, i) => ({ Status: "success", To: [{ MessageID: 1000 + i }] }));
  });
  await campaignService.processSendBatchJob(job({ runId: String(run._id), contactIds }));

  assert.equal(messages.length, 2);
  assert.equal(messages[0].From.Email, "news@shop.example");
  assert.equal(messages[0].CustomCampaign, "pm-test");
  assert.match(messages[0].CustomID, /^cm:[a-f0-9]{24}$/);
  assert.match(messages[0].Headers["List-Unsubscribe"], /\?m=[a-f0-9]{24}>$/);

  const after = await CampaignRun.findById(run._id).lean();
  assert.deepEqual([after.sent, after.failed, after.skipped, after.status], [2, 0, 1, "completed"]);
  assert.equal(await CampaignMessage.countDocuments({ run_id: run._id, provider_message_id: { $ne: null } }), 2);
});

test("a redelivered job sends and counts nothing again", async (t) => {
  const send = t.mock.method(mailjetApi, "sendMessages", async () => []);
  await CampaignRun.updateOne({ _id: run._id }, { $set: { status: "sending" } });
  await campaignService.processSendBatchJob(job({ runId: String(run._id), contactIds }, 1));
  assert.equal(send.mock.callCount(), 0);
  const after = await CampaignRun.findById(run._id).lean();
  assert.deepEqual([after.sent, after.failed, after.skipped], [2, 0, 1]);
});
