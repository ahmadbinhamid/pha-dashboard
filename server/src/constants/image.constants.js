// constants/image.constants.js
// Responsive WebP variants generated for uploaded product/content photos.

const IMAGE_VARIANT_WIDTHS = Object.freeze([320, 640, 960, 1600]);

// GIF is skipped: a variant would freeze an animation on its first frame.
const IMAGE_VARIANT_MIMES = Object.freeze(["image/jpeg", "image/jpg", "image/png", "image/webp"]);

const IMAGE_VARIANT_QUALITY = 80;

// Decoding limit: rejects pixel bombs before sharp allocates the bitmap.
const IMAGE_MAX_INPUT_PIXELS = 100_000_000;

const IMAGE_ALT_MAX_LENGTH = 250;

const BACKFILL_BATCH_SIZE = 50;

module.exports = {
  IMAGE_VARIANT_WIDTHS,
  IMAGE_VARIANT_MIMES,
  IMAGE_VARIANT_QUALITY,
  IMAGE_MAX_INPUT_PIXELS,
  IMAGE_ALT_MAX_LENGTH,
  BACKFILL_BATCH_SIZE,
};
