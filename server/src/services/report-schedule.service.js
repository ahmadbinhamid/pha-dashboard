// services/report-schedule.service.js
// Scheduled report emails: what to send, to whom, and the sweep sending them.

const ReportSchedule = require("../models/ReportSchedule");
const { logger } = require("../loaders/logging");
const config = require("../config");
const { httpError } = require("../utils/http/httpError");
const { computeNextRun } = require("../utils/campaignSchedule");
const { dayKey, shiftDay } = require("../utils/businessDays");
const { DIGEST_FREQUENCY, DIGEST_TIMEZONE } = require("../constants/inventory.constants");
const {
  REPORT_FORMAT,
  REPORT_ROW_LIMIT,
  REPORT_RUN_STATUS,
  REPORT_SCHEDULE_LIMIT,
  REPORT_MAX_ATTEMPTS,
  REPORT_RETRY_MINUTES,
} = require("../constants/report.constants");
const { buildReportSet, renderReportFile, limitRows } = require("./report-export.service");
const { inactiveTenantIds } = require("./tenant.service");
const emailService = require("./email/email.service");

const FREQUENCY_TITLE = {
  [DIGEST_FREQUENCY.DAILY]: "Daily report",
  [DIGEST_FREQUENCY.WEEKLY]: "Weekly report",
  [DIGEST_FREQUENCY.MONTHLY]: "Monthly report",
};

const nextRunFor = ({ frequency, weekday, month_day, send_time }, after) =>
  computeNextRun({ frequency, day_of_week: weekday, day_of_month: month_day, time: send_time, timezone: DIGEST_TIMEZONE }, after);

/** The finished period a run reports on: never includes the day it sends. */
function reportPeriod(frequency, now) {
  const yesterday = shiftDay(dayKey(now), -1);
  if (frequency === DIGEST_FREQUENCY.DAILY) return { from: yesterday, to: yesterday };
  if (frequency === DIGEST_FREQUENCY.WEEKLY) return { from: shiftDay(yesterday, -6), to: yesterday };
  const lastOfPrevious = shiftDay(`${dayKey(now).slice(0, 7)}-01`, -1);
  return { from: `${lastOfPrevious.slice(0, 7)}-01`, to: lastOfPrevious };
}

async function listSchedules(tenantId) {
  return ReportSchedule.find({ tenant_id: tenantId }).sort({ created_at: -1 });
}

async function findSchedule(id, tenantId) {
  const schedule = await ReportSchedule.findOne({ _id: id, tenant_id: tenantId });
  if (!schedule) throw httpError("Report schedule not found", 404);
  return schedule;
}

async function createSchedule(tenantId, userId, input) {
  if ((await ReportSchedule.countDocuments({ tenant_id: tenantId })) >= REPORT_SCHEDULE_LIMIT) {
    throw httpError(`You can have up to ${REPORT_SCHEDULE_LIMIT} scheduled reports`, 409);
  }
  const schedule = new ReportSchedule({ ...input, tenant_id: tenantId, created_by: userId });
  schedule.next_run_at = nextRunFor(schedule);
  return schedule.save();
}

const TIMING_FIELDS = ["frequency", "weekday", "month_day", "send_time", "is_active"];

async function updateSchedule(id, tenantId, input) {
  const schedule = await findSchedule(id, tenantId);
  schedule.set(input);
  // Switching back on starts from the next slot, never a missed one.
  if (TIMING_FIELDS.some((field) => schedule.isModified(field))) {
    schedule.next_run_at = nextRunFor(schedule);
    schedule.attempts = 0;
  }
  return schedule.save();
}

async function deleteSchedule(id, tenantId) {
  return (await findSchedule(id, tenantId)).softDelete();
}

/** Builds the files once, then queues one email per recipient. */
async function deliver(schedule, now) {
  const title = FREQUENCY_TITLE[schedule.frequency];
  const set = await buildReportSet(schedule.tenant_id, schedule.reports, { title, ...reportPeriod(schedule.frequency, now) });
  const formats = schedule.formats.length ? schedule.formats : [REPORT_FORMAT.PDF];
  const files = await Promise.all(formats.map((format) => renderReportFile(set, format)));
  await Promise.all(
    schedule.recipients.map((to) =>
      emailService.sendScheduledReport({
        to,
        name: schedule.name,
        title,
        range: set.range,
        summary: set.summary,
        reports: limitRows(set.reports, REPORT_ROW_LIMIT.EMAIL),
        companyProfile: set.profile,
        attachments: files.map(({ filename, buffer }) => ({ filename, content: buffer.toString("base64"), encoding: "base64" })),
      }),
    ),
  );
}

const succeeded = (now) => ({ last_run_at: now, last_status: REPORT_RUN_STATUS.SENT, last_error: null, attempts: 0 });

/** Sends now, without moving the schedule's next slot. */
async function sendNow(id, tenantId, now = new Date()) {
  const schedule = await findSchedule(id, tenantId);
  await deliver(schedule, now);
  schedule.set(succeeded(now));
  return schedule.save();
}

// Moving the slot on first means two workers can't both send one run.
function claim(schedule, now) {
  return ReportSchedule.findOneAndUpdate(
    { _id: schedule._id, is_active: true, next_run_at: schedule.next_run_at },
    { $set: { next_run_at: nextRunFor(schedule, now) } },
    { returnDocument: "after" },
  );
}

async function recordFailure(schedule, err, now) {
  const attempts = schedule.attempts + 1;
  const retry = attempts < REPORT_MAX_ATTEMPTS;
  const changes = { last_run_at: now, last_status: REPORT_RUN_STATUS.FAILED, last_error: err.message, attempts: retry ? attempts : 0 };
  if (retry) changes.next_run_at = new Date(now.getTime() + REPORT_RETRY_MINUTES * 60_000);
  await ReportSchedule.updateOne({ _id: schedule._id }, { $set: changes });
  logger.error(`[report-schedule] ${schedule._id}: run failed (attempt ${attempts}): ${err.message}`, { stack: err.stack });
}

async function runSchedule(schedule, now) {
  const claimed = await claim(schedule, now);
  if (!claimed) return "skipped";
  try {
    await deliver(claimed, now);
    await ReportSchedule.updateOne({ _id: claimed._id }, { $set: succeeded(now) });
    return "sent";
  } catch (err) {
    await recordFailure(claimed, err, now);
    return "failed";
  }
}

/** Sends every due schedule. NOTE: now/tenantIds are test seams. */
async function sweepReportSchedules({ now = new Date(), tenantIds = null } = {}) {
  if (!config.reports.sweepEnabled) return { skipped: true };
  const query = { is_active: true, next_run_at: { $lte: now }, tenant_id: { $nin: await inactiveTenantIds() } };
  if (tenantIds) query.tenant_id.$in = tenantIds;

  const summary = { sent: 0, skipped: 0, failed: 0 };
  // One at a time: each run builds whole files in a small worker heap.
  for await (const schedule of ReportSchedule.find(query).sort({ next_run_at: 1 }).cursor()) {
    summary[await runSchedule(schedule, now)]++;
  }
  if (summary.sent || summary.failed) logger.info(`[report-schedule] ${summary.sent} sent, ${summary.failed} failed`);
  return summary;
}

module.exports = { listSchedules, createSchedule, updateSchedule, deleteSchedule, sendNow, sweepReportSchedules, reportPeriod };
