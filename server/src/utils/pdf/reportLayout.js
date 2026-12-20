// utils/pdf/reportLayout.js
// Letterhead, rules and page numbers shared by the report PDFs.

const path = require("path");

const PAGE_MARGIN = 54;

const LOGO_PATH = path.join(__dirname, "../../assets/branding/logo.png");
const LOGO_SIZE = 36;
const LOGO_TEXT_GAP = 10;
const TITLE_WIDTH = 220;

const FONT_BOLD = "Helvetica-Bold";
const FONT = "Helvetica";

// Hardcoded dashboard tokens (--accent/--danger/...): PDFs can't read CSS vars.
const COLORS = {
  text: "#14181f",
  muted: "#6b7280",
  accent: "#f97015",
  border: "#e5e7eb",
  rowRule: "#f0f1f3",
  panel: "#f8f9fb",
  danger: "#ef4444",
  ok: "#16a34a",
};

const contentWidth = (doc) => doc.page.width - PAGE_MARGIN * 2;
const bottomLimit = (doc) => doc.page.height - PAGE_MARGIN - 24;

function formatDate(date) {
  return new Date(date).toLocaleDateString("en-AU", { year: "numeric", month: "short", day: "numeric", timeZone: "Australia/Sydney" });
}

function drawRule(doc, y, { color = COLORS.border, thickness = 0.75 } = {}) {
  doc.save().strokeColor(color).lineWidth(thickness).moveTo(PAGE_MARGIN, y).lineTo(PAGE_MARGIN + contentWidth(doc), y).stroke().restore();
}

/** Logo, company and title across the top; returns the y to carry on from. */
function drawLetterhead(doc, { companyName, title, subtitle }) {
  const top = PAGE_MARGIN;
  const textX = PAGE_MARGIN + LOGO_SIZE + LOGO_TEXT_GAP;
  const rightX = PAGE_MARGIN + contentWidth(doc) - TITLE_WIDTH;
  const nameWidth = rightX - textX - 16;
  const right = { width: TITLE_WIDTH, align: "right" };

  doc.font(FONT_BOLD).fontSize(7).fillColor(COLORS.accent).text(title.toUpperCase(), rightX, top + 2, { ...right, characterSpacing: 1.6 });
  doc.font(FONT).fontSize(9).fillColor(COLORS.muted).text(formatDate(new Date()), rightX, doc.y + 4, right);

  doc.image(LOGO_PATH, PAGE_MARGIN, top, { width: LOGO_SIZE, height: LOGO_SIZE });
  doc.font(FONT_BOLD).fontSize(13).fillColor(COLORS.text).text((companyName || "—").toUpperCase(), textX, top + 4, { width: nameWidth });
  if (subtitle) doc.font(FONT).fontSize(9).fillColor(COLORS.muted).text(subtitle, textX, doc.y + 4, { width: nameWidth });

  const ruleY = top + LOGO_SIZE + 14;
  drawRule(doc, ruleY, { color: COLORS.text, thickness: 2 });
  return ruleY + 20;
}

/** Needs bufferPages: the page count is only known at the end. */
function stampPageNumbers(doc) {
  const { start, count } = doc.bufferedPageRange();
  for (let i = start; i < start + count; i++) {
    doc.switchToPage(i);
    // Text below the bottom margin would otherwise start a blank page.
    doc.page.margins.bottom = 0;
    doc
      .font(FONT)
      .fontSize(7.5)
      .fillColor(COLORS.muted)
      .text(`Page ${i + 1} of ${count}`, PAGE_MARGIN, doc.page.height - PAGE_MARGIN + 6, { width: contentWidth(doc), align: "center", lineBreak: false });
  }
}

/** Resolves with the finished document's bytes; call doc.end() after. */
function collectPdf(doc) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    doc.on("data", (chunk) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
  });
}

module.exports = { PAGE_MARGIN, FONT, FONT_BOLD, COLORS, contentWidth, bottomLimit, formatDate, drawRule, drawLetterhead, stampPageNumbers, collectPdf };
