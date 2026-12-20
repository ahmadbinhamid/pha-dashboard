import type { TagAlign, TagFieldKey, TagFieldStyle, TagFont, TagLineSpacing, TagQrPosition, TagSizeMm, TagStyle } from "@/types/tags";

// Common Australian direct-thermal label sizes, "widthxheight" in mm.
const TAG_SIZES = ["50x25", "62x29", "76x25", "76x38", "76x50", "102x25", "102x36", "102x50", "102x76", "110x42"];
export const DEFAULT_TAG_SIZE = "76x25";
// Picker value that reveals the width and height inputs; never saved.
export const CUSTOM_TAG_SIZE = "custom";

export const TAG_SIZE_OPTIONS = [
  ...TAG_SIZES.map((size) => ({ value: size, label: `${size.replace("x", " × ")} mm` })),
  { value: CUSTOM_TAG_SIZE, label: "Custom size…" },
];

// Mirrors server constants/tag.constants.js; the server has the final say.
export const TAG_SIZE_LIMITS_MM = { width: { min: 40, max: 200 }, height: { min: 20, max: 150 } } as const;
export const TAG_SIZE_HINT = `Width ${TAG_SIZE_LIMITS_MM.width.min} to ${TAG_SIZE_LIMITS_MM.width.max}, height ${TAG_SIZE_LIMITS_MM.height.min} to ${TAG_SIZE_LIMITS_MM.height.max}.`;
const TAG_SIZE_PATTERN = /^(\d{2,3}(?:\.\d)?)x(\d{2,3}(?:\.\d)?)$/;

export const isPresetTagSize = (size: string) => TAG_SIZES.includes(size);

/** A "widthxheight" size in mm, or null when it can't be printed. */
export function parseTagSize(size: string): TagSizeMm | null {
  const match = TAG_SIZE_PATTERN.exec(size);
  if (!match) return null;
  const [width, height] = [Number(match[1]), Number(match[2])];
  const { width: w, height: h } = TAG_SIZE_LIMITS_MM;
  return width >= w.min && width <= w.max && height >= h.min && height <= h.max ? { width, height } : null;
}

// Unusable sizes (e.g. a bad cached style) fall back to the default.
export function tagSizeMm(style: Pick<TagStyle, "size">): TagSizeMm {
  return parseTagSize(style.size) ?? parseTagSize(DEFAULT_TAG_SIZE)!;
}

// NOTE: mobile app contract; it must register this scheme to open the product.
export const PRODUCT_TAG_DEEP_LINK_BASE = "autopartspro://product/";

export function productTagDeepLink(productId: string) {
  return `${PRODUCT_TAG_DEEP_LINK_BASE}${productId}`;
}

// Mirrors server constants/tag.constants.js; the server has the final say.
export const MAX_TAG_COPIES = 500;
export const TAG_FONT_PT = { min: 5, max: 14, step: 0.5 } as const;
export const TAG_MARGIN_MM = { min: 1, max: 4, step: 0.5 } as const;
export const TAG_BODY_FIELDS: readonly TagFieldKey[] = ["title", "note"];

export const DEFAULT_TAG_FIELDS: TagFieldStyle[] = [
  { key: "title", visible: true, size_pt: 8, bold: true },
  { key: "note", visible: true, size_pt: 6.5, bold: false },
  { key: "stock_number", visible: true, size_pt: 8.5, bold: true },
  { key: "bay", visible: true, size_pt: 7.5, bold: true },
];

export const DEFAULT_TAG_STYLE: TagStyle = {
  size: DEFAULT_TAG_SIZE,
  font: "helvetica",
  qr_position: "left",
  align: "left",
  line_spacing: "normal",
  margin_mm: 2,
  fields: DEFAULT_TAG_FIELDS,
};

export const TAG_FIELD_LABEL: Record<TagFieldKey, string> = {
  title: "Product title",
  note: "Note",
  stock_number: "Stock number",
  bay: "Bay",
};

export const TAG_FONT_OPTIONS: { value: TagFont; label: string }[] = [
  { value: "helvetica", label: "Sans (Helvetica)" },
  { value: "times", label: "Serif (Times)" },
  { value: "courier", label: "Mono (Courier)" },
];

export const TAG_QR_POSITION_OPTIONS: { value: TagQrPosition; label: string }[] = [
  { value: "left", label: "QR on the left" },
  { value: "right", label: "QR on the right" },
];

export const TAG_ALIGN_OPTIONS: { value: TagAlign; label: string }[] = [
  { value: "left", label: "Left aligned" },
  { value: "center", label: "Centred" },
];

export const TAG_LINE_SPACING_OPTIONS: { value: TagLineSpacing; label: string }[] = [
  { value: "tight", label: "Tight" },
  { value: "normal", label: "Normal" },
  { value: "relaxed", label: "Relaxed" },
];

export const TAG_LINE_HEIGHT: Record<TagLineSpacing, number> = { tight: 1.05, normal: 1.15, relaxed: 1.3 };
