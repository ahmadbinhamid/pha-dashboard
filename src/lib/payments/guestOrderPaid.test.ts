import test from "node:test";
import assert from "node:assert/strict";
import { isGuestOrderPaid } from "./guestOrderPaid.ts";

test("a fulfilled order that still owes shows the Pay button", () => {
  assert.equal(isGuestOrderPaid({ payment_status: "pending_payment", amount_due: 21700 }), false);
  assert.equal(isGuestOrderPaid({ payment_status: "partially_paid", amount_due: 18300 }), false);
});

test("a paid order, or one with nothing due, shows as paid", () => {
  assert.equal(isGuestOrderPaid({ payment_status: "paid", amount_due: 0 }), true);
  assert.equal(isGuestOrderPaid({ payment_status: "partially_paid", amount_due: 0 }), true);
});

test("no order yet is not paid", () => {
  assert.equal(isGuestOrderPaid(undefined), false);
});
