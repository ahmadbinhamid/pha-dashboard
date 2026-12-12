// services/mailjet/mailjet-delivery.service.test.js
// Mailjet results map onto the mailer's { ok, permanent } contract.

const test = require("node:test");
const assert = require("node:assert/strict");
const mailjetApi = require("./mailjet.api.service");
const connectionService = require("./mailjet-connection.service");
const { sendBatch } = require("./mailjet-delivery.service");

const account = { creds: { apiKey: "k", secretKey: "s" }, from: { Email: "shop@example.com", Name: "Shop" } };
const mail = (to) => ({ to, subject: "Hi", html: "<p>Hello</p>", customId: "cm:1" });

test("per-message results keep order; 4xx is permanent, 5xx is not", async (t) => {
  let sent;
  t.mock.method(mailjetApi, "sendMessages", async (_creds, messages) => {
    sent = messages;
    return [
      { Status: "success", To: [{ Email: "a@x.com", MessageID: 123 }] },
      { Status: "error", Errors: [{ StatusCode: 400, ErrorMessage: "bad address", ErrorRelatedTo: ["To[0].Email"] }] },
      { Status: "error", Errors: [{ StatusCode: 503, ErrorMessage: "try later" }] },
    ];
  });
  const results = await sendBatch("t1", account, [mail("a@x.com"), mail("b@x"), mail("c@x.com")]);
  assert.deepEqual(results[0], { ok: true, permanent: false, providerMessageId: "123" });
  assert.equal(results[1].permanent, true);
  assert.equal(results[1].recipientRejected, true);
  assert.equal(results[2].permanent, false);
  assert.equal(sent[0].TextPart.trim(), "Hello");
  assert.equal(sent[0].From.Email, "shop@example.com");
});

test("rejected keys flag the connection and fail every message", async (t) => {
  const flagged = [];
  t.mock.method(connectionService, "markAuthFailure", async (tenantId) => flagged.push(tenantId));
  t.mock.method(mailjetApi, "sendMessages", async () => {
    throw Object.assign(new Error("Mailjet rejected this API key and secret key"), { status: 422, code: "mailjet_auth" });
  });
  const results = await sendBatch("t1", account, [mail("a@x.com"), mail("b@x.com")]);
  assert.ok(results.every((r) => !r.ok && r.permanent));
  assert.deepEqual(flagged, ["t1"]);
});
