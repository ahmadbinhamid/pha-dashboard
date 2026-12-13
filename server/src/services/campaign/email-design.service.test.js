// services/campaign/email-design.service.test.js
// New builder blocks render, columns scale to four, Outlook gets VML.

const test = require("node:test");
const assert = require("node:assert/strict");
const { renderDesignHtml, youtubeThumbnail } = require("./email-design.service");
const { remaining } = require("./countdown-image.service");
const { design } = require("../../validators/campaign-design.validation");

const CTX = { storeName: "Parts Hub", logoUrl: null, storefrontUrl: "https://shop.example" };
const render = (blocks) => renderDesignHtml({ settings: {}, blocks }, CTX);
const leaf = (id, type, props = {}) => ({ id, type, props });

test("four columns get fixed pixel widths that fill the row", () => {
  const cols = [1, 2, 3, 4].map((n) => ({ blocks: [leaf(`h${n}`, "heading", { text: `Col ${n}` })] }));
  const html = render([leaf("c", "columns", { gap: 16, columns: cols })]);
  assert.equal(html.match(/class="col" width="138"/g).length, 4);
  assert.ok(html.includes("Col 4"));
  assert.equal(design.validate({ blocks: [leaf("c", "columns", { columns: [...cols, cols[0]] })] }).error?.details[0].type, "array.max");
});

test("buttons carry an Outlook VML fallback and a normal link for others", () => {
  const html = render([leaf("b", "button", { label: "Shop", url: "/shop", bg_color: "#f97316", text_color: "#ffffff" })]);
  assert.match(html, /<!--\[if mso\]><v:roundrect[^>]+href="https:\/\/shop\.example\/shop"/);
  assert.match(html, /<!--\[if !mso\]><!-->.*<a href="https:\/\/shop\.example\/shop"/);
});

test("discount, video, countdown, header and footer render", () => {
  const html = render([
    leaf("h", "header", { links: [{ label: "Brakes", url: "/shop/brakes" }] }),
    leaf("d", "discount", { title: "Your code", code: "SAVE20" }),
    leaf("v", "video", { url: "https://youtu.be/dQw4w9WgXcQ", caption: "Fitting guide" }),
    leaf("t", "countdown", { end_at: "2030-01-01T00:00:00Z", label: "Sale ends in" }),
    leaf("f", "footer", { text: "1 Main St\nMelbourne", links: [{ label: "Contact", url: "/contact" }] }),
  ]);
  assert.ok(html.includes("SAVE20"));
  assert.ok(html.includes("img.youtube.com/vi/dQw4w9WgXcQ/hqdefault.jpg"));
  assert.match(html, /countdown\.png\?end=2030-01-01T00%3A00%3A00\.000Z/);
  assert.ok(html.includes("1 Main St<br />Melbourne"));
  assert.ok(html.includes('href="https://shop.example/shop/brakes"'));
});

test("header and footer can't sit inside a column", () => {
  const bad = { blocks: [leaf("c", "columns", { columns: [{ blocks: [leaf("f", "footer")] }] })] };
  assert.ok(design.validate(bad).error);
});

test("youtube links of every shape give a thumbnail; others don't", () => {
  for (const url of ["https://www.youtube.com/watch?v=dQw4w9WgXcQ", "https://youtube.com/shorts/dQw4w9WgXcQ"]) {
    assert.ok(youtubeThumbnail(url));
  }
  assert.equal(youtubeThumbnail("https://vimeo.com/1"), null);
});

test("countdown splits the time left and stops at zero", () => {
  const now = Date.parse("2026-01-01T00:00:00Z");
  const parts = remaining("2026-01-03T05:07:30Z", now).map((p) => p.value);
  assert.deepEqual(parts, ["02", "05", "07"]);
  assert.deepEqual(remaining("2025-01-01T00:00:00Z", now).map((p) => p.value), ["00", "00", "00"]);
});
