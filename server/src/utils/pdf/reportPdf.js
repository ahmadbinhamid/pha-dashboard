// utils/pdf/reportPdf.js
// Business report PDF: headline figures, a sales chart, then each table.

const PDFDocument = require("pdfkit");
const { COLUMN_TYPE } = require("../../constants/report.constants");
const { formatValue, formatMoney, formatPeriod, formatChange, headlineFigures, isNumeric } = require("../reportFormat");
const {
  PAGE_MARGIN,
  FONT,
  FONT_BOLD,
  COLORS,
  contentWidth,
  bottomLimit,
  drawRule,
  drawLetterhead,
  stampPageNumbers,
  collectPdf,
} = require("./reportLayout");

const TILE_HEIGHT = 58;
const TILE_GAP = 10;
const CHART_HEIGHT = 90;
const ROW_HEIGHT = 18;
const CELL_GAP = 8;
// Title, header and a few rows must fit, or the table starts a new page.
const TABLE_MIN_HEIGHT = 110;

// Relative column widths; text takes what the figures don't need.
const COLUMN_WEIGHT = {
  [COLUMN_TYPE.TEXT]: 2,
  [COLUMN_TYPE.DATE]: 1.3,
  [COLUMN_TYPE.NUMBER]: 0.9,
  [COLUMN_TYPE.MONEY]: 1.4,
  [COLUMN_TYPE.PERCENT]: 1,
};

function drawTiles(doc, summary, y) {
  const figures = headlineFigures(summary);
  const width = (contentWidth(doc) - TILE_GAP * (figures.length - 1)) / figures.length;
  figures.forEach(({ label, value, type, change }, i) => {
    const x = PAGE_MARGIN + i * (width + TILE_GAP);
    const line = { width: width - 20, lineBreak: false, ellipsis: true };
    doc.save().roundedRect(x, y, width, TILE_HEIGHT, 6).fillAndStroke(COLORS.panel, COLORS.border).restore();
    doc.font(FONT).fontSize(8).fillColor(COLORS.muted).text(label, x + 10, y + 9, line);
    doc.font(FONT_BOLD).fontSize(14).fillColor(COLORS.text).text(formatValue(value, type), x + 10, y + 21, line);
    const tone = change === null ? COLORS.muted : change >= 0 ? COLORS.ok : COLORS.danger;
    doc.font(FONT).fontSize(7.5).fillColor(tone).text(formatChange(change), x + 10, y + 42, line);
  });
  return y + TILE_HEIGHT + 22;
}

function drawRevenueChart(doc, { range, dailyRevenueCents }, y) {
  const peak = Math.max(...dailyRevenueCents);
  if (dailyRevenueCents.length < 2 || peak <= 0) return y;
  doc.font(FONT_BOLD).fontSize(10).fillColor(COLORS.text).text("Revenue per day", PAGE_MARGIN, y);
  doc.font(FONT).fontSize(8).fillColor(COLORS.muted).text(`Best day ${formatMoney(peak)}`, PAGE_MARGIN, y, { width: contentWidth(doc), align: "right" });

  const base = y + 18 + CHART_HEIGHT;
  const step = contentWidth(doc) / dailyRevenueCents.length;
  const barWidth = Math.min(step * 0.7, 28);
  dailyRevenueCents.forEach((cents, i) => {
    if (cents <= 0) return;
    const height = Math.max((cents / peak) * CHART_HEIGHT, 1);
    doc.save().rect(PAGE_MARGIN + i * step + (step - barWidth) / 2, base - height, barWidth, height).fill(COLORS.accent).restore();
  });
  drawRule(doc, base);
  const dates = { width: contentWidth(doc), lineBreak: false };
  doc.font(FONT).fontSize(7.5).fillColor(COLORS.muted);
  doc.text(formatValue(range.from, COLUMN_TYPE.DATE), PAGE_MARGIN, base + 5, dates);
  doc.text(formatValue(range.to, COLUMN_TYPE.DATE), PAGE_MARGIN, base + 5, { ...dates, align: "right" });
  return base + 34;
}

function columnBoxes(doc, columns) {
  // The first text column names the row, so it gets the most room.
  const weights = columns.map((c, i) => (i === 0 && c.type === COLUMN_TYPE.TEXT ? 3 : COLUMN_WEIGHT[c.type]));
  const unit = contentWidth(doc) / weights.reduce((a, b) => a + b, 0);
  let x = PAGE_MARGIN;
  return columns.map((column, i) => {
    const box = { ...column, x, width: weights[i] * unit - (i === columns.length - 1 ? 0 : CELL_GAP), align: isNumeric(column.type) ? "right" : "left" };
    x += weights[i] * unit;
    return box;
  });
}

const drawCells = (doc, boxes, y, textOf) =>
  boxes.forEach((box) => doc.text(textOf(box), box.x, y, { width: box.width, align: box.align, height: 10, lineBreak: true, ellipsis: true }));

function drawTableHeader(doc, boxes, y) {
  doc.font(FONT_BOLD).fontSize(7.5).fillColor(COLORS.muted);
  drawCells(doc, boxes, y, (b) => b.label.toUpperCase());
  drawRule(doc, y + 13, { color: COLORS.text, thickness: 1 });
  return y + 20;
}

function drawTable(doc, report, startY) {
  let y = startY;
  if (y + TABLE_MIN_HEIGHT > bottomLimit(doc)) {
    doc.addPage();
    y = PAGE_MARGIN;
  }
  doc.font(FONT_BOLD).fontSize(12).fillColor(COLORS.text).text(report.title, PAGE_MARGIN, y);
  doc.font(FONT).fontSize(8.5).fillColor(COLORS.muted).text(report.description, PAGE_MARGIN, y + 16, { width: contentWidth(doc) });
  y = doc.y + 12;

  if (!report.rows.length) {
    doc.font(FONT).fontSize(9).fillColor(COLORS.muted).text("Nothing to show for this period.", PAGE_MARGIN, y);
    return y + 34;
  }

  const boxes = columnBoxes(doc, report.columns);
  const nextRow = (rows = 1) => {
    if (y + (rows - 1) * ROW_HEIGHT <= bottomLimit(doc)) return;
    doc.addPage();
    y = drawTableHeader(doc, boxes, PAGE_MARGIN);
  };
  y = drawTableHeader(doc, boxes, y);

  for (const [i, row] of report.rows.entries()) {
    // The last row stays with its total, never a total alone on a page.
    nextRow(report.totals && i === report.rows.length - 1 ? 2 : 1);
    doc.font(FONT).fontSize(8.5).fillColor(COLORS.text);
    drawCells(doc, boxes, y, (b) => formatValue(row[b.key], b.type));
    drawRule(doc, y + ROW_HEIGHT - 5, { color: COLORS.rowRule });
    y += ROW_HEIGHT;
  }
  if (report.totals) {
    nextRow();
    doc.font(FONT_BOLD).fontSize(8.5).fillColor(COLORS.text);
    drawCells(doc, boxes, y, (b) => (b.key === boxes[0].key ? "Total" : b.key in report.totals ? formatValue(report.totals[b.key], b.type) : ""));
    y += ROW_HEIGHT;
  }
  const left = report.total_rows - report.rows.length;
  if (left > 0) {
    nextRow();
    doc.font(FONT).fontSize(8).fillColor(COLORS.muted).text(`${left} more in the Excel version. Totals include them.`, PAGE_MARGIN, y);
    y += ROW_HEIGHT;
  }
  return y + 22;
}

/** Landscape A4, so nine columns stay readable. */
function buildReportPdfBuffer({ title, companyName, range, summary, reports }) {
  const doc = new PDFDocument({ size: "A4", layout: "landscape", margin: PAGE_MARGIN, bufferPages: true, info: { Title: title } });
  const done = collectPdf(doc);
  let y = drawLetterhead(doc, { companyName, title, subtitle: formatPeriod(range) });
  y = drawTiles(doc, summary, y);
  y = drawRevenueChart(doc, summary, y);
  for (const report of reports) y = drawTable(doc, report, y);
  stampPageNumbers(doc);
  doc.end();
  return done;
}

module.exports = { buildReportPdfBuffer };
