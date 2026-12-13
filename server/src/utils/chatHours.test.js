// utils/chatHours.test.js
// Opening hours are read in the store's own time zone.

const test = require("node:test");
const assert = require("node:assert/strict");
const { isWithinHours } = require("./chatHours");

const HOURS = [{ day: 1, open: "08:30", close: "17:00" }];
const TZ = "Australia/Melbourne";

test("open on Monday 9am Melbourne, closed at 5pm and on Sunday", () => {
  // 2026-12-14 is a Monday; Melbourne is UTC+11 in December.
  assert.equal(isWithinHours(HOURS, TZ, new Date("2026-12-13T22:00:00Z")), true);
  assert.equal(isWithinHours(HOURS, TZ, new Date("2026-12-14T06:00:00Z")), false);
  assert.equal(isWithinHours(HOURS, TZ, new Date("2026-12-13T02:00:00Z")), false);
});
