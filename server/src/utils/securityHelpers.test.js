// utils/securityHelpers.test.js
// Startup guard, log redaction, internal-address block and email HTML.

const test = require("node:test");
const assert = require("node:assert/strict");
const { assertSecureConfig, insecureSettings } = require("../config/assertSecureConfig");
const { redactUrl } = require("./http/redactUrl");
const { assertPublicHost, isPrivateAddress } = require("./publicHost");
const { createTemplate } = require("../validators/campaign.validation");

const SAFE = {
  env: "production",
  jwt: { secret: "s".repeat(48) },
  security: { encryptionKey: "ab".repeat(32) },
  cors: { allowedOrigins: ["https://app.example.com"] },
};

test("production refuses placeholder or missing secrets", () => {
  assert.doesNotThrow(() => assertSecureConfig(SAFE));
  const unsafe = { ...SAFE, jwt: { secret: "change_me_to_a_long_random_string" }, security: {}, cors: { allowedOrigins: [] } };
  assert.equal(insecureSettings(unsafe).length, 3);
  assert.throws(() => assertSecureConfig(unsafe), /JWT_SECRET/);
  assert.doesNotThrow(() => assertSecureConfig({ ...unsafe, env: "development" }));
});

test("link credentials never reach the logs", () => {
  assert.equal(redactUrl("/api/v1/order/1?token=abc&page=2"), "/api/v1/order/1?token=[redacted]&page=2");
  assert.equal(redactUrl("/api/v1/invitations/token/abc/accept"), "/api/v1/invitations/token/[redacted]/accept");
  assert.equal(redactUrl("/api/v1/campaigns/mailjet/webhook/abc"), "/api/v1/campaigns/mailjet/webhook/[redacted]");
  assert.equal(redactUrl("/api/v1/product?search=pads"), "/api/v1/product?search=pads");
});

test("internal addresses are refused as a mail server", async () => {
  for (const ip of ["127.0.0.1", "10.1.2.3", "172.18.0.2", "192.168.1.1", "169.254.169.254", "::1", "::ffff:127.0.0.1", "fd00::1"]) {
    assert.equal(isPrivateAddress(ip), true, ip);
  }
  assert.equal(isPrivateAddress("8.8.8.8"), false);
  await assert.rejects(assertPublicHost("localhost"), { status: 400 });
});

test("script in an email text block is removed before it is saved", () => {
  const block = { id: "a", type: "text", props: { html: '<p>Hi</p><img src=x onerror="alert(1)"><script>1</script>' } };
  const { value } = createTemplate.body.validate({ name: "T", design: { blocks: [block] } }, { stripUnknown: true });
  const { html } = value.design.blocks[0].props;
  assert.match(html, /<p>Hi<\/p>/);
  assert.doesNotMatch(html, /onerror|script/);
});
