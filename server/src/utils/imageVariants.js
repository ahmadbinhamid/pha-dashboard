// utils/imageVariants.js
// Resizes one stored image into WebP width variants beside the original.

const path = require("path");
const sharp = require("sharp");
const {
  IMAGE_VARIANT_WIDTHS,
  IMAGE_VARIANT_QUALITY,
  IMAGE_MAX_INPUT_PIXELS,
} = require("../constants/image.constants");

/** "<uuid>.jpg" at 640 -> "<uuid>-640w.webp". */
function variantFileName(fileName, width) {
  const base = path.basename(fileName, path.extname(fileName));
  return `${base}-${width}w.webp`;
}

function variantFileNames(fileName) {
  return IMAGE_VARIANT_WIDTHS.map((w) => variantFileName(fileName, w));
}

// Never upscale: only widths strictly narrower than the original.
function targetWidths(originalWidth) {
  return IMAGE_VARIANT_WIDTHS.filter((w) => w < originalWidth);
}

// EXIF-rotated size, so a portrait phone photo reports portrait dimensions.
function orientedSize({ width, height, orientation }) {
  return orientation >= 5 ? { width: height, height: width } : { width, height };
}

/** Writes the variants into `dir`; the original file is only read. */
async function generateWebpVariants(fileName, dir) {
  const source = path.join(dir, fileName);
  const opts = { limitInputPixels: IMAGE_MAX_INPUT_PIXELS };
  const { width, height } = orientedSize(await sharp(source, opts).metadata());
  const variants = [];
  for (const w of targetWidths(width)) {
    const file_name = variantFileName(fileName, w);
    await sharp(source, opts)
      .rotate()
      .resize({ width: w, withoutEnlargement: true })
      .webp({ quality: IMAGE_VARIANT_QUALITY })
      .toFile(path.join(dir, file_name));
    variants.push({ width: w, file_name });
  }
  return { width, height, variants };
}

module.exports = { variantFileName, variantFileNames, targetWidths, generateWebpVariants };
