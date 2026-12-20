// services/report-schedule.service.test.js
// Scheduled reports go out once, on time, for the right period. Needs Mongo.

const test = require("node:test");
const { before, after, beforeEach, mock } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const config = require("../config");
require("../models");
const ReportSchedule = require("../models/ReportSchedule");
const { fixtureId } = require("../testUtils/fixtureTenants");
const emailService = require("./email/email.service");
const { renderDocument } = require("./email/templateLoader");
const { createSchedule, updateSchedule, deleteSchedule, listSchedules, sendNow, sweepReportSchedules, reportPeriod } = require("./report-schedule.service");
const { REPORT } = require("../constants/report.constants");

// Far in the future, so a running dev worker never picks these up as due.
const DUE = new Date("2090-03-06T21:00:00Z");
const NOW = new Date("2090-03-06T21:02:00Z");
const sent = mock.method(emailService, "sendScheduledReport", async () => {});

before(() => mongoose.connect(config.mongoUri));
after(() => mongoose.disconnect());
beforeEach(() => {
  sent.mock.resetCalls();
  sent.mock.mockImplementation(async () => {});
});

const input = (extra = {}) => ({
  name: "Owner summary",
  reports: [REPORT.SALES_BY_PERSON],
  formats: ["pdf", "xlsx"],
  recipients: ["owner@example.com", "boss@example.com"],
  frequency: "daily",
  send_time: "08:00",
  ...extra,
});

async function dueSchedule(tenant, extra) {
  const schedule = await createSchedule(tenant, fixtureId(), input(extra));
  await ReportSchedule.updateOne({ _id: schedule._id }, { $set: { next_run_at: DUE } });
  return schedule;
}

const reload = (schedule) => ReportSchedule.findById(schedule._id).lean();

test("periods are finished ones: yesterday, the last 7 days, last month", () => {
  // 8am on 1 March in Sydney, still February in UTC.
  const now = new Date("2026-02-28T21:00:00Z");
  assert.deepEqual(reportPeriod("daily", now), { from: "2026-02-28", to: "2026-02-28" });
  assert.deepEqual(reportPeriod("weekly", now), { from: "2026-02-22", to: "2026-02-28" });
  assert.deepEqual(reportPeriod("monthly", now), { from: "2026-02-01", to: "2026-02-28" });
  assert.deepEqual(reportPeriod("monthly", new Date("2026-01-05T00:00:00Z")), { from: "2025-12-01", to: "2025-12-31" });
});

test("a due report reaches each recipient once, even with two workers", async () => {
  const tenant = fixtureId();
  const schedule = await dueSchedule(tenant);
  const sweep = () => sweepReportSchedules({ now: NOW, tenantIds: [tenant] });
  const results = await Promise.all([sweep(), sweep()]);
  assert.equal(results.reduce((sum, r) => sum + r.sent, 0), 1);
  assert.deepEqual(sent.mock.calls.map((c) => c.arguments[0].to).sort(), ["boss@example.com", "owner@example.com"]);

  const mail = sent.mock.calls[0].arguments[0];
  assert.deepEqual(mail.range, { from: "2090-03-06", to: "2090-03-06" });
  assert.deepEqual(mail.attachments.map((a) => a.filename.split(".").pop()), ["pdf", "xlsx"]);

  const after1 = await reload(schedule);
  assert.equal(after1.last_status, "sent");
  assert.equal(after1.next_run_at.toISOString(), "2090-03-07T21:00:00.000Z");
  await sweep();
  assert.equal(sent.mock.callCount(), 2);
});

test("a failure retries, then waits for the next slot with the reason kept", async () => {
  const tenant = fixtureId();
  const schedule = await dueSchedule(tenant);
  sent.mock.mockImplementation(async () => {
    throw new Error("Queue is down");
  });
  let now = NOW;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    assert.equal((await sweepReportSchedules({ now, tenantIds: [tenant] })).failed, 1);
    const row = await reload(schedule);
    assert.deepEqual([row.last_status, row.last_error], ["failed", "Queue is down"]);
    if (attempt < 3) assert.equal(row.next_run_at - now, 15 * 60_000);
    else assert.deepEqual([row.attempts, row.next_run_at.toISOString()], [0, "2090-03-07T21:00:00.000Z"]);
    now = row.next_run_at;
  }
});

test("paused and deleted schedules never send; resuming skips missed slots", async () => {
  const tenant = fixtureId();
  const [paused, removed] = [await dueSchedule(tenant), await dueSchedule(tenant)];
  await updateSchedule(paused._id, tenant, { is_active: false });
  await ReportSchedule.updateOne({ _id: paused._id }, { $set: { next_run_at: DUE } });
  await deleteSchedule(removed._id, tenant);
  await sweepReportSchedules({ now: NOW, tenantIds: [tenant] });
  assert.equal(sent.mock.callCount(), 0);
  assert.equal((await listSchedules(tenant)).length, 1);
  const resumed = await updateSchedule(paused._id, tenant, { is_active: true });
  assert.ok(resumed.next_run_at > new Date() && resumed.next_run_at < DUE);
});

test("send now leaves the next slot alone, and stays inside the organisation", async () => {
  const [tenant, other] = [fixtureId(), fixtureId()];
  const schedule = await dueSchedule(tenant);
  await sendNow(schedule._id, tenant);
  assert.equal(sent.mock.callCount(), 2);
  assert.equal((await reload(schedule)).next_run_at.toISOString(), DUE.toISOString());
  for (const call of [sendNow, deleteSchedule]) await assert.rejects(call(schedule._id, other), { status: 404 });
  await assert.rejects(updateSchedule(schedule._id, other, { name: "Mine" }), { status: 404 });
});

test("the email template renders its figures and tables, escaped", () => {
  const html = renderDocument(
    "scheduledReport",
    {
      title: "Weekly report",
      name: "<b>x</b>",
      figures: [{ label: "Revenue", value: "$10.00" }],
      reports: [{ title: "Sales", columns: [{ label: "Name", align: "left" }], rows: [{ cells: [{ text: "Amy", align: "left" }] }], more: 3 }],
    },
    "Subject",
  );
  for (const text of ["$10.00", "Amy", "3 more", "&lt;b&gt;x"]) assert.ok(html.includes(text), text);
});
