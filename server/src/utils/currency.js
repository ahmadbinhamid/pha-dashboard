// utils/currency.js

// Integer GST-inclusive cents to display text; never interpolate raw cents.
function formatCentsAsDollars(cents) {
  return `A$${(cents / 100).toFixed(2)}`;
}

module.exports = { formatCentsAsDollars };
