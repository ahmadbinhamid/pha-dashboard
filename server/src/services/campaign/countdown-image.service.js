// services/campaign/countdown-image.service.js
// Draws an email countdown as a PNG, fresh each time an email is opened.

const sharp = require("sharp");
const { escapeHtml } = require("../../utils/emailHtml");
const { COUNTDOWN_IMAGE } = require("../../constants/campaign.constants");

const UNITS = [
  ["DAYS", 86400],
  ["HRS", 3600],
  ["MINS", 60],
];
// Redrawn at most this often per distinct timer, so opens stay cheap.
const CACHE_TTL_MS = 30 * 1000;
const CACHE_MAX = 200;
const cache = new Map();

/** Whole days, hours and minutes left; all zero once the end has passed. */
function remaining(end, now = Date.now()) {
  let secs = Math.max(0, Math.floor((new Date(end).getTime() - now) / 1000));
  return UNITS.map(([label, size]) => {
    const value = Math.floor(secs / size);
    secs -= value * size;
    return { label, value: String(Math.min(value, 99)).padStart(2, "0") };
  });
}

function svgFor({ end, bg, fg, expired }) {
  const { WIDTH: w, HEIGHT: h } = COUNTDOWN_IMAGE;
  const parts = remaining(end);
  const font = "font-family=\"Arial, Helvetica, sans-serif\" text-anchor=\"middle\"";
  const over = parts.every((p) => p.value === "00");
  const body = over
    ? `<text x="${w / 2}" y="${h / 2 + 8}" ${font} font-size="24" font-weight="bold" fill="#${fg}">${escapeHtml(expired)}</text>`
    : parts
        .map((p, i) => {
          const x = (w / parts.length) * (i + 0.5);
          return (
            `<text x="${x}" y="52" ${font} font-size="40" font-weight="bold" fill="#${fg}">${p.value}</text>` +
            `<text x="${x}" y="78" ${font} font-size="12" letter-spacing="2" fill="#${fg}" opacity="0.75">${p.label}</text>`
          );
        })
        .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" rx="10" fill="#${bg}"/>${body}</svg>`;
}

/** PNG bytes for one timer; params are pre-validated hex colours and text. */
async function renderCountdownPng(params) {
  const key = JSON.stringify(params);
  const hit = cache.get(key);
  if (hit && hit.expires > Date.now()) return hit.png;
  const png = await sharp(Buffer.from(svgFor(params))).png().toBuffer();
  if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value);
  cache.set(key, { png, expires: Date.now() + CACHE_TTL_MS });
  return png;
}

module.exports = { renderCountdownPng, remaining };
