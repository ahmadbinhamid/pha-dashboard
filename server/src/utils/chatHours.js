// utils/chatHours.js
// Whether a moment falls inside a weekly opening-hours table.

const { zonedParts } = require("./campaignSchedule");

const minutesOf = (hhmm) => {
  const [h, m] = String(hhmm).split(":").map(Number);
  return h * 60 + (m || 0);
};

/** hours: [{ day: 0-6, open: "08:30", close: "17:00" }] in `timezone`. */
function isWithinHours(hours, timezone, now = new Date()) {
  const p = zonedParts(now, timezone);
  const minute = p.hour * 60 + p.minute;
  return hours.some((h) => h.day === p.weekday && minute >= minutesOf(h.open) && minute < minutesOf(h.close));
}

module.exports = { isWithinHours };
