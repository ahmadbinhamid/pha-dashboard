// services/campaign/campaign-link.service.test.js
// Clicks count per person per link, and stats group by URL. Mongo.

const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const config = require("../../config");
const { fixtureId } = require("../../testUtils/fixtureTenants");
const CampaignRun = require("../../models/CampaignRun");
const linkService = require("./campaign-link.service");
const templateService = require("./campaign-template.service");

const TENANT = fixtureId();

test.before(() => mongoose.connect(config.mongoUri));
test.after(() => mongoose.disconnect());

test("clicks count once per person for the SMTP run, and group by URL", async () => {
  const campaignId = new mongoose.Types.ObjectId();
  const run = await CampaignRun.create({
    tenant_id: TENANT,
    campaign_id: campaignId,
    subject: "s",
    body_html: "<p>x</p>",
    links: ["https://a.test/1", "https://a.test/2"],
  });
  const [p1, p2] = [new mongoose.Types.ObjectId(), new mongoose.Types.ObjectId()];
  assert.equal(await linkService.recordClick(run._id, 0, p1), "https://a.test/1");
  await linkService.recordClick(run._id, 0, p1);
  await linkService.recordClick(run._id, 1, p1);
  await linkService.recordClick(run._id, 0, p2);
  assert.equal(await linkService.recordClick(run._id, 9, p2), null);

  assert.equal((await CampaignRun.findById(run._id).lean()).clicked, 2);
  const stats = await linkService.linkStats(TENANT, campaignId);
  assert.deepEqual(stats, [
    { url: "https://a.test/1", clicks: 3, unique_clicks: 2 },
    { url: "https://a.test/2", clicks: 1, unique_clicks: 1 },
  ]);
  assert.deepEqual(await linkService.linkStats(fixtureId(), campaignId), []);
});

test("a template copies with a (copy) name, in its own store only", async () => {
  const t = await templateService.createTemplate(TENANT, { name: "Sale", design: { settings: {}, blocks: [] } });
  const copy = await templateService.duplicateTemplate(t._id, TENANT);
  assert.equal(copy.name, "Sale (copy)");
  await assert.rejects(templateService.duplicateTemplate(t._id, fixtureId()), (e) => e.status === 404);
});
