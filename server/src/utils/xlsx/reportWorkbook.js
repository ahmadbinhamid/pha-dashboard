// utils/xlsx/reportWorkbook.js
// Business report as Excel: a summary sheet, then one sheet per report.

const ExcelJS = require("exceljs");
const { COLUMN_TYPE } = require("../../constants/report.constants");
const { DIGEST_TIMEZONE } = require("../../constants/inventory.constants");
const { zonedParts } = require("../campaignSchedule");
const { formatPeriod, headlineFigures, toDate } = require("../reportFormat");

const NUMBER_FORMAT = {
  [COLUMN_TYPE.MONEY]: '"$"#,##0.00;[Red]-"$"#,##0.00',
  [COLUMN_TYPE.NUMBER]: "#,##0",
  [COLUMN_TYPE.PERCENT]: "0.0%",
  [COLUMN_TYPE.DATE]: "d mmm yyyy",
};
const HEADER_FILL = { type: "pattern", pattern: "solid", fgColor: { argb: "FF14181F" } };
const MAX_COLUMN_WIDTH = 48;
const SHEET_NAME_MAX = 31;

// Excel dates have no timezone, so write the Sydney calendar day itself.
function excelDay(value) {
  const { year, month, day } = zonedParts(toDate(value), DIGEST_TIMEZONE);
  return new Date(Date.UTC(year, month - 1, day));
}

// Real numbers and dates, so the sheet can be summed, sorted and filtered.
function cellValue(value, type) {
  if (value === null || value === undefined || value === "") return null;
  if (type === COLUMN_TYPE.MONEY) return value / 100;
  if (type === COLUMN_TYPE.PERCENT) return value / 100;
  if (type === COLUMN_TYPE.DATE) return excelDay(value);
  return value;
}

function styleHeader(row) {
  row.font = { bold: true, color: { argb: "FFFFFFFF" } };
  row.fill = HEADER_FILL;
}

function addSummarySheet(workbook, { title, companyName, range, summary }) {
  const sheet = workbook.addWorksheet("Summary");
  sheet.columns = [{ width: 26 }, { width: 20 }, { width: 22 }];
  sheet.addRow([companyName || ""]).font = { bold: true, size: 14 };
  sheet.addRow([title]);
  sheet.addRow([formatPeriod(range)]);
  sheet.addRow([]);
  styleHeader(sheet.addRow(["Figure", "This period", "Change vs previous"]));
  for (const { label, value, type, change } of headlineFigures(summary)) {
    const row = sheet.addRow([label, cellValue(value, type), cellValue(change, COLUMN_TYPE.PERCENT)]);
    row.getCell(2).numFmt = NUMBER_FORMAT[type];
    row.getCell(3).numFmt = NUMBER_FORMAT[COLUMN_TYPE.PERCENT];
  }
}

function addReportSheet(workbook, report) {
  const sheet = workbook.addWorksheet(report.title.slice(0, SHEET_NAME_MAX), { views: [{ state: "frozen", ySplit: 1 }] });
  const widthOf = ({ key, label }) => Math.min(Math.max(label.length, ...report.rows.slice(0, 200).map((r) => String(r[key] ?? "").length)) + 4, MAX_COLUMN_WIDTH);
  sheet.columns = report.columns.map((c) => ({
    header: c.label,
    key: c.key,
    width: c.type === COLUMN_TYPE.TEXT ? widthOf(c) : 15,
    style: NUMBER_FORMAT[c.type] ? { numFmt: NUMBER_FORMAT[c.type] } : {},
  }));
  styleHeader(sheet.getRow(1));
  const addValues = (row) => sheet.addRow(Object.fromEntries(report.columns.map((c) => [c.key, cellValue(row[c.key], c.type)])));
  report.rows.forEach(addValues);
  if (report.rows.length) sheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: report.rows.length + 1, column: report.columns.length } };
  if (report.totals) {
    const row = addValues(report.totals);
    row.getCell(1).value = "Total";
    row.font = { bold: true };
  }
}

async function buildReportWorkbookBuffer(data) {
  const workbook = new ExcelJS.Workbook();
  addSummarySheet(workbook, data);
  for (const report of data.reports) addReportSheet(workbook, report);
  return Buffer.from(await workbook.xlsx.writeBuffer());
}

module.exports = { buildReportWorkbookBuffer };
