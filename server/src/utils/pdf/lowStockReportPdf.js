// utils/pdf/lowStockReportPdf.js
// Low-stock digest PDF; invoicePdf.js letterhead style, none of its machinery.

const PDFDocument = require("pdfkit");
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

const MONO = "Courier";

const COLUMNS = { item: 0, sku: 270, variant: 370, stock: 470 };
const COLUMN_WIDTHS = { item: 262, sku: 92, variant: 92 };
const stockWidth = (doc) => contentWidth(doc) - COLUMNS.stock;
const ROW_HEIGHT = 20;

function drawTableHeader(doc, y) {
  doc.font(FONT_BOLD).fontSize(8).fillColor(COLORS.muted);
  doc.text("ITEM", PAGE_MARGIN + COLUMNS.item, y, { width: COLUMN_WIDTHS.item, characterSpacing: 0.6 });
  doc.text("SKU", PAGE_MARGIN + COLUMNS.sku, y, { width: COLUMN_WIDTHS.sku, characterSpacing: 0.6 });
  doc.text("VARIANT", PAGE_MARGIN + COLUMNS.variant, y, { width: COLUMN_WIDTHS.variant, characterSpacing: 0.6 });
  doc.text("STOCK", PAGE_MARGIN + COLUMNS.stock, y, {
    width: stockWidth(doc),
    align: "right",
    characterSpacing: 0.6,
  });
  const ruleY = y + 14;
  drawRule(doc, ruleY, { color: COLORS.text, thickness: 1 });
  return ruleY + 10;
}

function drawRow(doc, item, y) {
  doc.font(FONT).fontSize(9).fillColor(COLORS.text);
  doc.text(item.title || "—", PAGE_MARGIN + COLUMNS.item, y, { width: COLUMN_WIDTHS.item - 8 });
  doc.font(MONO).fontSize(8.5).fillColor(COLORS.muted);
  doc.text(item.sku || "—", PAGE_MARGIN + COLUMNS.sku, y, { width: COLUMN_WIDTHS.sku - 8 });
  doc.font(FONT).fontSize(9).fillColor(COLORS.muted);
  doc.text(item.variant_name || "—", PAGE_MARGIN + COLUMNS.variant, y, { width: COLUMN_WIDTHS.variant - 8 });
  doc.font(FONT_BOLD).fontSize(9).fillColor(COLORS.danger);
  doc.text(String(item.stock), PAGE_MARGIN + COLUMNS.stock, y, { width: stockWidth(doc), align: "right" });
  drawRule(doc, y + ROW_HEIGHT - 6, { color: COLORS.rowRule });
  return y + ROW_HEIGHT;
}

// items: getLowStockItems' rows, unmapped, as sendLowStockDigest gets them.
function buildLowStockReportPdfBuffer(items, { companyProfile = {}, threshold } = {}) {
  const doc = new PDFDocument({ size: "A4", margin: PAGE_MARGIN, bufferPages: true });
  const done = collectPdf(doc);
  const subtitle = threshold == null ? null : `Items at or below ${threshold} unit${threshold === 1 ? "" : "s"} in stock`;

  let y = drawLetterhead(doc, { companyName: companyProfile.company_name, title: "Low stock report", subtitle });
  y = drawTableHeader(doc, y);
  for (const item of items) {
    if (y > bottomLimit(doc)) {
      doc.addPage();
      y = drawTableHeader(doc, PAGE_MARGIN);
    }
    y = drawRow(doc, item, y);
  }

  stampPageNumbers(doc);
  doc.end();
  return done;
}

module.exports = { buildLowStockReportPdfBuffer };
