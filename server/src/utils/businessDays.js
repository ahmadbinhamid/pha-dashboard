// utils/businessDays.js
// Report date ranges in whole Sydney days, the stores' trading day.

const { zonedTimeToUtc } = require("./campaignSchedule");
const { DIGEST_TIMEZONE } = require("../constants/inventory.constants");

const DAY_MS = 86_400_000;
const dayFormat = new Intl.DateTimeFormat("en-CA", { timeZone: DIGEST_TIMEZONE, year: "numeric", month: "2-digit", day: "2-digit" });

/** "YYYY-MM-DD" of an instant on the Sydney calendar. */
const dayKey = (date) => dayFormat.format(new Date(date));

/** The calendar day `days` after a "YYYY-MM-DD" key. */
const shiftDay = (key, days) => new Date(Date.parse(key) + days * DAY_MS).toISOString().slice(0, 10);

/** UTC instant a Sydney calendar day starts at. */
function startOfDay(key) {
  const [year, month, day] = key.split("-").map(Number);
  return zonedTimeToUtc({ year, month, day, hour: 0, minute: 0 }, DIGEST_TIMEZONE);
}

// A picked date arrives as "YYYY-MM-DD", or as Joi's UTC midnight of it.
const toKey = (value) => (value instanceof Date ? value.toISOString() : String(value)).slice(0, 10);

/** `from`/`to` inclusive or the last `days`, plus the same length before. */
function resolveRange({ days = 30, from, to } = {}, now = new Date()) {
  const last = from && to ? toKey(to) : dayKey(now);
  const first = from && to ? toKey(from) : shiftDay(last, 1 - days);
  const dayCount = Math.round((Date.parse(last) - Date.parse(first)) / DAY_MS) + 1;
  return {
    from: first,
    to: last,
    dayCount,
    dayKeys: Array.from({ length: dayCount }, (_, i) => shiftDay(first, i)),
    since: startOfDay(first),
    until: startOfDay(shiftDay(last, 1)),
    previousSince: startOfDay(shiftDay(first, -dayCount)),
  };
}

module.exports = { dayKey, shiftDay, startOfDay, resolveRange };
