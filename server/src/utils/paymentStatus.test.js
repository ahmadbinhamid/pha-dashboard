// utils/paymentStatus.test.js

const test = require("node:test");
const assert = require("node:assert/strict");
const { deriveLedgerPaymentStatus, getAmountOwed } = require("./paymentStatus");

test("no refunds: status follows net paid against the order total", () => {
  assert.equal(deriveLedgerPaymentStatus({ total: 21700, netPaid: 0, refunded: 0 }), "pending_payment");
  assert.equal(deriveLedgerPaymentStatus({ total: 21700, netPaid: 20000, refunded: 0 }), "partially_paid");
  assert.equal(deriveLedgerPaymentStatus({ total: 21700, netPaid: 21700, refunded: 0 }), "paid");
});

test("part-paid order keeps owing its shortfall after a partial refund", () => {
  const ledger = { total: 21700, netPaid: 10000, refunded: 10000 };
  assert.equal(getAmountOwed(ledger), 1700);
  assert.equal(deriveLedgerPaymentStatus(ledger), "partially_paid");
});

test("a refund of everything paid on a part-paid order leaves it unpaid", () => {
  const ledger = { total: 21700, netPaid: 0, refunded: 10000 };
  assert.equal(getAmountOwed(ledger), 11700);
  assert.equal(deriveLedgerPaymentStatus(ledger), "pending_payment");
});

test("paid-in-full then refunded owes nothing; refunds aren't re-billed", () => {
  const partial = { total: 21700, netPaid: 11700, refunded: 10000 };
  assert.equal(getAmountOwed(partial), 0);
  assert.equal(deriveLedgerPaymentStatus(partial), "partially_refunded");

  const full = { total: 21700, netPaid: 0, refunded: 21700 };
  assert.equal(getAmountOwed(full), 0);
  assert.equal(deriveLedgerPaymentStatus(full), "refunded");
});

test("collecting the shortfall after a refund settles as partially_refunded", () => {
  const ledger = { total: 21700, netPaid: 11700, refunded: 10000 };
  assert.equal(deriveLedgerPaymentStatus(ledger), "partially_refunded");
});
