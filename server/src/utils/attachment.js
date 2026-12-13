// utils/attachment.js
// Attachment URLs, disk paths and kinds.

const path = require("path");
const config = require("../config");
const { UPLOAD_TYPES, UPLOAD_KIND } = require("../constants/upload.constants");
const { IMAGE_VARIANT_WIDTHS } = require("../constants/image.constants");

const LARGEST_VARIANT_WIDTH = Math.max(...IMAGE_VARIANT_WIDTHS);

const IMAGE_MIMES = Object.keys(UPLOAD_TYPES).filter((m) => UPLOAD_TYPES[m].kind === UPLOAD_KIND.IMAGE);

function getAttachmentType(mimeType) {
  return UPLOAD_TYPES[mimeType]?.kind ?? UPLOAD_KIND.FILE;
}

function buildAttachmentUrl(fileName) {
  if (!fileName) return null;
  return `${config.uploads.url}/${fileName}`;
}

// Workers share the uploads volume, so this path also suits nodemailer.
function buildAttachmentFilePath(fileName) {
  if (!fileName) return null;
  return path.join(config.uploads.dir, fileName);
}

/** "url 320w, url 640w, ..." or null when no variants exist yet. */
function buildAttachmentSrcset({ file_name, width, variants } = {}) {
  if (!variants?.length) return null;
  const entries = [...variants]
    .sort((a, b) => a.width - b.width)
    .map((v) => `${buildAttachmentUrl(v.file_name)} ${v.width}w`);
  // Variants stop below a small original, so it serves the top size itself.
  if (width && width <= LARGEST_VARIANT_WIDTH) entries.push(`${buildAttachmentUrl(file_name)} ${width}w`);
  return entries.join(", ");
}

// `url` is a virtual, missing on .lean()/$lookup results, so fill it in.
function withAttachmentUrl(attachment) {
  if (!attachment) return attachment;
  return {
    ...attachment,
    url: attachment.url ?? buildAttachmentUrl(attachment.file_name),
    srcset: attachment.srcset ?? buildAttachmentSrcset(attachment),
    ...(Array.isArray(attachment.variants) && {
      variants: attachment.variants.map((v) => ({ ...v, url: buildAttachmentUrl(v.file_name) })),
    }),
  };
}

function withAttachmentUrls(attachments) {
  return (attachments || []).map(withAttachmentUrl);
}

module.exports = {
  IMAGE_MIMES,
  getAttachmentType,
  buildAttachmentUrl,
  buildAttachmentSrcset,
  buildAttachmentFilePath,
  withAttachmentUrl,
  withAttachmentUrls,
};
