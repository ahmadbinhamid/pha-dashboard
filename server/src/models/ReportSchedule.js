// models/ReportSchedule.js
// Reports emailed daily, weekly or monthly, on Sydney time.

const { model, Schema } = require("mongoose");
const { buildSchema } = require("./base.model");
const { DIGEST_FREQUENCY, DIGEST_MONTH_DAY_MAX } = require("../constants/inventory.constants");
const { REPORT, REPORT_FORMAT, REPORT_RUN_STATUS, REPORT_SCHEDULE_NAME_MAX } = require("../constants/report.constants");

const reportScheduleSchema = buildSchema({
  tenant_id: { type: Schema.Types.ObjectId, ref: "Tenant", required: true },
  name: { type: String, required: true, trim: true, maxlength: REPORT_SCHEDULE_NAME_MAX },
  reports: { type: [{ type: String, enum: Object.values(REPORT) }], required: true },
  formats: { type: [{ type: String, enum: Object.values(REPORT_FORMAT) }], default: [REPORT_FORMAT.PDF] },
  recipients: { type: [{ type: String, lowercase: true, trim: true }], required: true },

  frequency: { type: String, enum: Object.values(DIGEST_FREQUENCY), default: DIGEST_FREQUENCY.WEEKLY },
  // 0 = Sunday ... 6 = Saturday; weekly only.
  weekday: { type: Number, min: 0, max: 6, default: 1 },
  month_day: { type: Number, min: 1, max: DIGEST_MONTH_DAY_MAX, default: 1 },
  // Sydney wall clock, so daylight saving never moves it.
  send_time: { type: String, default: "08:00" },

  is_active: { type: Boolean, default: true },
  next_run_at: { type: Date, default: null },
  // Failed tries of the current run; 0 once it has gone out.
  attempts: { type: Number, default: 0 },

  last_run_at: { type: Date, default: null },
  last_status: { type: String, enum: [...Object.values(REPORT_RUN_STATUS), null], default: null },
  last_error: { type: String, default: null },

  created_by: { type: Schema.Types.ObjectId, ref: "User", default: null },
});

reportScheduleSchema.index({ tenant_id: 1, created_at: -1 });
// The sweep: what is due now, across every organisation.
reportScheduleSchema.index({ is_active: 1, next_run_at: 1 });

module.exports = model("ReportSchedule", reportScheduleSchema);
