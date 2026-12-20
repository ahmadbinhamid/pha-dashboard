// services/report-export.service.js
// Turns reports into PDF and Excel files, for download and for email.

const { REPORT_FORMAT, REPORT_ROW_LIMIT } = require("../constants/report.constants");
const { buildReportPdfBuffer } = require("../utils/pdf/reportPdf");
const { buildReportWorkbookBuffer } = require("../utils/xlsx/reportWorkbook");
const { createReportContext, buildReport, buildSummary } = require("./report-detail.service");
const { getCompanyProfile } = require("./tenant-settings.service");

const FILES = {
  [REPORT_FORMAT.PDF]: { build: buildReportPdfBuffer, rows: REPORT_ROW_LIMIT.PDF, contentType: "application/pdf" },
  [REPORT_FORMAT.XLSX]: {
    build: buildReportWorkbookBuffer,
    rows: REPORT_ROW_LIMIT.XLSX,
    contentType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  },
};

const DEFAULT_TITLE = "Business report";

/** Headline figures and full tables for `keys`, loading the sales once. */
async function buildReportSet(tenantId, keys, { title = DEFAULT_TITLE, ...params }) {
  const ctx = createReportContext(tenantId, params);
  const [profile, summary, reports] = await Promise.all([
    getCompanyProfile(tenantId),
    buildSummary(ctx),
    Promise.all(keys.map((key) => buildReport(key, ctx, REPORT_ROW_LIMIT.XLSX))),
  ]);
  const { from, to } = ctx.range;
  return { title, profile, companyName: profile.company_name, range: { from, to }, summary, reports };
}

const limitRows = (reports, limit) => reports.map((r) => ({ ...r, rows: r.rows.slice(0, limit) }));

async function renderReportFile(set, format) {
  const { build, rows, contentType } = FILES[format];
  const buffer = await build({ ...set, reports: limitRows(set.reports, rows) });
  return { buffer, contentType, filename: `business-report-${set.range.from}-to-${set.range.to}.${format}` };
}

async function exportReports(tenantId, { reports, format, ...params }) {
  return renderReportFile(await buildReportSet(tenantId, reports, params), format);
}

module.exports = { buildReportSet, renderReportFile, exportReports, limitRows };
