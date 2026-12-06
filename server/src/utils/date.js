// utils/date.js
// Calendar arithmetic shared by services.

/** A new Date `days` calendar days after `date`, keeping the time of day. */
function addDays(date, days) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

/** created_at filter for an inclusive YYYY-MM-DD range; null when unset. */
function dayRangeFilter(from, to) {
  if (!from && !to) return null;
  const range = {};
  if (from) range.$gte = new Date(from);
  if (to) range.$lt = addDays(new Date(to), 1);
  return range;
}

module.exports = { addDays, dayRangeFilter };
