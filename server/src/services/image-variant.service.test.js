// services/image-variant.service.test.js
// Variant generation, backfill idempotency and tenant-scoped alt. Mongo.

const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("crypto");
const fs = require("fs/promises");
const os = require("os");
const path = require("path");
const mongoose = require("mongoose");
const sharp = require("sharp");
const config = require("../config");
const Attachment = require("../models/Attachment");
const { fixtureId } = require("../testUtils/fixtureTenants");
const variantService = require("./image-variant.service");
const { updateAttachmentAlt } = require("./attachment.service");

const TENANT = fixtureId();
const OTHER_TENANT = fixtureId();
let dir;

test.before(async () => {
  await mongoose.connect(config.mongoUri);
  dir = await fs.mkdtemp(path.join(os.tmpdir(), "img-variant-svc-"));
});
test.after(async () => {
  await fs.rm(dir, { recursive: true, force: true });
  await mongoose.disconnect();
});

async function imageAttachment(tenantId, { width = 1200, mime = "image/jpeg", onDisk = true } = {}) {
  const file_name = `${crypto.randomUUID()}.jpg`;
  if (onDisk) {
    const img = sharp({ create: { width, height: width / 2, channels: 3, background: "#336699" } });
    await img.jpeg().toFile(path.join(dir, file_name));
  }
  return Attachment.create({ tenant_id: tenantId, uid: crypto.randomUUID(), file_name, mime_type: mime, type: "image" });
}

test("generateAttachmentVariants records size and variants once", async () => {
  const att = await imageAttachment(TENANT);
  const first = await variantService.generateAttachmentVariants(att._id, { dir });
  assert.deepEqual(first, { width: 1200, variants: 3 });
  const saved = await Attachment.findById(att._id).lean();
  assert.equal(saved.height, 600);
  assert.deepEqual(saved.variants.map((v) => v.width), [320, 640, 960]);
  assert.deepEqual(await variantService.generateAttachmentVariants(att._id, { dir }), { skipped: true });
});

test("gif and non-image attachments are skipped", () => {
  assert.equal(variantService.needsVariants({ file_name: "a.gif", type: "image", mime_type: "image/gif" }), false);
  assert.equal(variantService.needsVariants({ file_name: "a.pdf", type: "file", mime_type: "application/pdf" }), false);
});

test("backfill is dry by default, then idempotent", async () => {
  const tenant = fixtureId();
  await imageAttachment(tenant);
  await imageAttachment(tenant, { onDisk: false });
  const dry = await variantService.backfillImageVariants({ tenantId: tenant, dir });
  assert.deepEqual(dry, { scanned: 2, processed: 1, failed: 0, missing: 1 });
  assert.equal(await Attachment.countDocuments({ tenant_id: tenant, width: { $ne: null } }), 0);

  const real = await variantService.backfillImageVariants({ tenantId: tenant, dir, dryRun: false, batchSize: 1 });
  assert.deepEqual(real, { scanned: 2, processed: 1, failed: 0, missing: 1 });
  const again = await variantService.backfillImageVariants({ tenantId: tenant, dir, dryRun: false });
  assert.deepEqual(again, { scanned: 1, processed: 0, failed: 0, missing: 1 });
});

test("updateAttachmentAlt saves for the owner and refuses other tenants", async () => {
  const att = await imageAttachment(TENANT, { onDisk: false });
  assert.equal(att.alt, "");
  const updated = await updateAttachmentAlt(att._id, TENANT, "Front brake pad set");
  assert.equal(updated.alt, "Front brake pad set");
  assert.equal(await updateAttachmentAlt(att._id, OTHER_TENANT, "hijack"), null);
  assert.equal((await Attachment.findById(att._id).lean()).alt, "Front brake pad set");
});
