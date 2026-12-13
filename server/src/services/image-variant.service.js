// services/image-variant.service.js
// WebP width variants for image attachments: on upload and as a backfill.

const fs = require("fs/promises");
const path = require("path");
const config = require("../config");
const Attachment = require("../models/Attachment");
const { logger } = require("../loaders/logging");
const { enqueueImageVariants } = require("../queues/platform.queue");
const { generateWebpVariants } = require("../utils/imageVariants");
const { IMAGE_VARIANT_MIMES, BACKFILL_BATCH_SIZE } = require("../constants/image.constants");

// A null width marks "not processed", so a failed file is retried next run.
const PENDING_FILTER = Object.freeze({
  type: "image",
  mime_type: { $in: IMAGE_VARIANT_MIMES },
  file_name: { $ne: null },
  width: null,
  deleted_at: null,
});

function needsVariants(attachment) {
  return Boolean(
    attachment?.file_name &&
      attachment.type === "image" &&
      IMAGE_VARIANT_MIMES.includes(attachment.mime_type) &&
      attachment.width == null,
  );
}

// updateOne skips the soft-delete hook, so the filter repeats it.
function variantUpdate(attachment, result) {
  return { updateOne: { filter: { _id: attachment._id, width: null, deleted_at: null }, update: { $set: result } } };
}

/** Worker entry: resizes one attachment unless done, deleted or not raster. */
async function generateAttachmentVariants(attachmentId, { dir = config.uploads.dir } = {}) {
  const attachment = await Attachment.findById(attachmentId).select("file_name mime_type type width").lean();
  if (!needsVariants(attachment)) return { skipped: true };
  const result = await generateWebpVariants(attachment.file_name, dir);
  await Attachment.bulkWrite([variantUpdate(attachment, result)]);
  return { width: result.width, variants: result.variants.length };
}

/** Upload hook: queues the resize; a Redis outage leaves it to the backfill. */
async function queueAttachmentVariants(attachment) {
  if (!needsVariants(attachment)) return;
  try {
    await enqueueImageVariants(String(attachment._id));
  } catch (err) {
    logger.warn(`[image-variants] ${attachment._id}: not queued: ${err.message}`);
  }
}

async function fileExists(dir, fileName) {
  return fs.access(path.join(dir, fileName)).then(() => true, () => false);
}

// Dry run only checks the originals are on disk; nothing is written.
async function processBatch(batch, { dryRun, dir }) {
  const totals = { processed: 0, failed: 0, missing: 0 };
  const ops = [];
  for (const attachment of batch) {
    if (!(await fileExists(dir, attachment.file_name))) {
      totals.missing++;
      continue;
    }
    if (dryRun) {
      totals.processed++;
      continue;
    }
    try {
      ops.push(variantUpdate(attachment, await generateWebpVariants(attachment.file_name, dir)));
      totals.processed++;
    } catch (err) {
      totals.failed++;
      logger.warn(`[image-variants] ${attachment._id} (${attachment.file_name}): ${err.message}`);
    }
  }
  if (ops.length) await Attachment.bulkWrite(ops, { ordered: false });
  return totals;
}

function addTotals(into, from) {
  for (const key of Object.keys(from)) into[key] += from[key];
}

/** Cursor over unprocessed images, one bulkWrite per batch; idempotent. */
async function backfillImageVariants({
  dryRun = true,
  tenantId = null,
  dir = config.uploads.dir,
  batchSize = BACKFILL_BATCH_SIZE,
  onBatch = () => {},
} = {}) {
  const filter = { ...PENDING_FILTER, ...(tenantId && { tenant_id: tenantId }) };
  const cursor = Attachment.find(filter)
    .select("_id file_name")
    .sort({ _id: 1 })
    .lean()
    .cursor({ batchSize });
  const totals = { scanned: 0, processed: 0, failed: 0, missing: 0 };
  let batch = [];
  const flush = async () => {
    const result = await processBatch(batch, { dryRun, dir });
    addTotals(totals, { scanned: batch.length, ...result });
    onBatch({ ...totals });
    batch = [];
  };
  for await (const attachment of cursor) {
    batch.push(attachment);
    if (batch.length >= batchSize) await flush();
  }
  if (batch.length) await flush();
  return totals;
}

module.exports = {
  needsVariants,
  generateAttachmentVariants,
  queueAttachmentVariants,
  backfillImageVariants,
};
