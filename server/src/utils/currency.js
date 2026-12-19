// utils/currency.js

// Integer GST-inclusive cents to display text; never interpolate raw cents.
function formatCentsAsDollars(cents) {
  return `A$${(cents / 100).toFixed(2)}`;
}

const audFormat = (digits) =>
  new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD", minimumFractionDigits: digits, maximumFractionDigits: digits });
const AUD_WHOLE = audFormat(0);
const AUD_CENTS = audFormat(2);

/** Shopper-facing amount, e.g. "$1,000" or "$12.50". */
function formatDollars(cents) {
  return (cents % 100 ? AUD_CENTS : AUD_WHOLE).format(cents / 100);
}

module.exports = { formatCentsAsDollars, formatDollars };
