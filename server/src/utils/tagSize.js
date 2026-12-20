// utils/tagSize.js
// Reads a tag's "widthxheight" size in mm, preset or custom.

const { TAG_SIZE_LIMITS_MM: LIMITS } = require("../constants/tag.constants");

const SIZE_PATTERN = /^(\d{2,3}(?:\.\d)?)x(\d{2,3}(?:\.\d)?)$/;

const within = (mm, { min, max }) => mm >= min && mm <= max;

/** The size in stored form ("110.0x42" is "110x42"), or null if unusable. */
function normalizeTagSize(size) {
  const match = SIZE_PATTERN.exec(size ?? "");
  if (!match) return null;
  const [width, height] = [Number(match[1]), Number(match[2])];
  return within(width, LIMITS.width) && within(height, LIMITS.height) ? `${width}x${height}` : null;
}

module.exports = { normalizeTagSize };
