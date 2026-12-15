// services/attachment.service.js

const fs = require("fs");
const crypto = require("crypto");
const Attachment = require("../models/Attachment");
const { getAttachmentType, buildAttachmentFilePath } = require("../utils/attachment");
const { variantFileNames } = require("../utils/imageVariants");
const { queueAttachmentVariants } = require("./image-variant.service");

async function listAttachments(tenantId, { skip, limit }) {
  const [items, total] = await Promise.all([
    Attachment.find({ tenant_id: tenantId }).sort({ created_at: -1 }).skip(skip).limit(limit),
    Attachment.countDocuments({ tenant_id: tenantId }),
  ]);
  return { items, total };
}

async function createAttachment(file, userId, tenantId) {
  const uid = crypto.randomUUID();
  const attachment = await Attachment.create({
    tenant_id: tenantId,
    uid,
    file_name: file.filename,
    original_name: file.originalname,
    mime_type: file.mimetype,
    size: file.size,
    uploaded_by: userId,
    type: getAttachmentType(file.mimetype),
  });
  // NOTE: queued, not inline: ~0.4s of sharp per photo, 20 photos per upload.
  void queueAttachmentVariants(attachment);
  return attachment;
}

async function findAttachment(id, tenantId) {
  return Attachment.findOne({ _id: id, tenant_id: tenantId });
}

function unlinkIfPresent(fileName) {
  const diskPath = buildAttachmentFilePath(fileName);
  if (fs.existsSync(diskPath)) {
    fs.unlinkSync(diskPath);
  }
}

// Variant names derive from the original's, so no DB read is needed here.
function removeAttachmentFile(fileName) {
  if (!fileName) return;
  unlinkIfPresent(fileName);
  variantFileNames(fileName).forEach(unlinkIfPresent);
}

/** Tenant-scoped; null when the attachment isn't this tenant's. */
async function updateAttachmentAlt(id, tenantId, alt) {
  return Attachment.findOneAndUpdate({ _id: id, tenant_id: tenantId }, { $set: { alt } }, { returnDocument: "after" });
}

async function remove(attachment) {
  removeAttachmentFile(attachment.file_name);
  await attachment.softDelete();
}

module.exports = {
  listAttachments,
  createAttachment,
  findAttachment,
  updateAttachmentAlt,
  removeAttachmentFile,
  remove,
};
