// utils/imageVariants.test.js
// WebP variants: right widths, never upscaled, original untouched.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs/promises");
const os = require("os");
const path = require("path");
const sharp = require("sharp");
const { generateWebpVariants, variantFileName, targetWidths } = require("./imageVariants");
const { buildAttachmentSrcset, withAttachmentUrl } = require("./attachment");

let dir;

test.before(async () => {
  dir = await fs.mkdtemp(path.join(os.tmpdir(), "img-variants-"));
});
test.after(() => fs.rm(dir, { recursive: true, force: true }));

async function writeImage(fileName, width, height, format = "jpeg") {
  const img = sharp({ create: { width, height, channels: 3, background: { r: 200, g: 80, b: 20 } } });
  await img[format]().toFile(path.join(dir, fileName));
}

test("variant names are predictable and webp", () => {
  assert.equal(variantFileName("abc.jpg", 640), "abc-640w.webp");
  assert.equal(variantFileName("abc.webp", 320), "abc-320w.webp");
});

test("only widths below the original are targeted", () => {
  assert.deepEqual(targetWidths(1000), [320, 640, 960]);
  assert.deepEqual(targetWidths(1600), [320, 640, 960]);
  assert.deepEqual(targetWidths(300), []);
});

test("a large jpeg gets every width, sized proportionally", async () => {
  await writeImage("big.jpg", 2000, 1000);
  const before = await fs.readFile(path.join(dir, "big.jpg"));
  const result = await generateWebpVariants("big.jpg", dir);
  assert.equal(result.width, 2000);
  assert.equal(result.height, 1000);
  assert.deepEqual(result.variants.map((v) => v.width), [320, 640, 960, 1600]);
  for (const v of result.variants) {
    const meta = await sharp(path.join(dir, v.file_name)).metadata();
    assert.equal(meta.format, "webp");
    assert.equal(meta.width, v.width);
    assert.equal(meta.height, v.width / 2);
  }
  assert.deepEqual(await fs.readFile(path.join(dir, "big.jpg")), before);
});

test("a small png is never upscaled", async () => {
  await writeImage("small.png", 700, 700, "png");
  const result = await generateWebpVariants("small.png", dir);
  assert.deepEqual(result.variants.map((v) => v.width), [320, 640]);
  await assert.rejects(fs.access(path.join(dir, variantFileName("small.png", 960))));
});

test("srcset lists variants, plus the original when it is the top size", () => {
  const variants = [{ width: 640, file_name: "a-640w.webp" }, { width: 320, file_name: "a-320w.webp" }];
  const srcset = buildAttachmentSrcset({ file_name: "a.png", width: 700, variants });
  assert.match(srcset, /a-320w\.webp 320w, .*a-640w\.webp 640w, .*a\.png 700w$/);
  const big = buildAttachmentSrcset({ file_name: "b.jpg", width: 4000, variants });
  assert.doesNotMatch(big, /b\.jpg/);
  assert.equal(buildAttachmentSrcset({ file_name: "c.jpg", variants: [] }), null);
});

test("withAttachmentUrl adds srcset and variant urls, keeping old fields", () => {
  const out = withAttachmentUrl({ file_name: "a.jpg", width: 2000, variants: [{ width: 320, file_name: "a-320w.webp" }] });
  assert.match(out.url, /\/a\.jpg$/);
  assert.match(out.variants[0].url, /\/a-320w\.webp$/);
  assert.match(out.srcset, /a-320w\.webp 320w/);
  assert.equal(withAttachmentUrl({ file_name: "d.pdf" }).srcset, null);
});
