// utils/trackedLinks.test.js
// Web links are found once each, rewritten consistently, and signed.

const test = require("node:test");
const assert = require("node:assert/strict");
const { extractTrackableLinks, rewriteTrackedLinks, clickUrl, verifyClick } = require("./trackedLinks");

const HTML =
  '<a href="https://a.test/x?y=1&amp;z=2">A</a><a href="mailto:hi@a.test">M</a>' +
  '<a href="https://a.test/x?y=1&amp;z=2">A again</a><a href="https://b.test/{{email}}">tag</a>';

test("only unique web links are tracked, merge-tag links are left alone", () => {
  assert.deepEqual(extractTrackableLinks(HTML), ["https://a.test/x?y=1&z=2"]);
});

test("every copy of a link points at the same tracked index", () => {
  const out = rewriteTrackedLinks(HTML, ["https://a.test/x?y=1&z=2"], (i) => `T${i}`);
  assert.equal(out.match(/href="T0"/g).length, 2);
  assert.ok(out.includes('href="mailto:hi@a.test"'));
});

test("click URLs verify, and a tampered one doesn't", () => {
  const url = clickUrl("a".repeat(24), 3, "b".repeat(24));
  const [runId, index, contactId, sig] = url.split("/c/")[1].split("/");
  assert.ok(verifyClick(runId, index, contactId, sig));
  assert.equal(verifyClick(runId, "4", contactId, sig), false);
  assert.equal(verifyClick(runId, index, contactId, "x"), false);
});
