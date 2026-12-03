// Parses TipTap HTML for invoice and PDF; mirror server/src/utils/richText.js.

export interface RichTextRun {
  text: string;
  bold: boolean;
  italic: boolean;
}

export interface RichTextBlock {
  /** List marker ("•" or "3.") to print before the line; null if plain. */
  marker: string | null;
  runs: RichTextRun[];
}

const HTML_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
};

function decodeEntities(text: string) {
  return text
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCharCode(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code: string) => String.fromCharCode(parseInt(code, 16)))
    .replace(/&([a-z]+);/gi, (match, name: string) => HTML_ENTITIES[name.toLowerCase()] ?? match);
}

const BLOCK_TAGS = /^(p|div|li|h[1-6]|blockquote|tr)$/;
const BOLD_TAGS = /^(strong|b)$/;
const ITALIC_TAGS = /^(em|i)$/;
const HEADING_TAGS = /^h[1-6]$/;

const BULLET_MARKER = "\u2022";

/** Adjacent runs with identical marks become one; the block is then trimmed. */
function normalizeRuns(runs: RichTextRun[]): RichTextRun[] {
  const merged: RichTextRun[] = [];
  for (const run of runs) {
    const last = merged[merged.length - 1];
    if (last && last.bold === run.bold && last.italic === run.italic) last.text += run.text;
    else merged.push({ ...run });
  }
  if (merged.length) {
    merged[0].text = merged[0].text.replace(/^\s+/, "");
    merged[merged.length - 1].text = merged[merged.length - 1].text.replace(/\s+$/, "");
  }
  return merged.filter((run) => run.text.length > 0);
}

export function richTextToBlocks(value?: string | null): RichTextBlock[] {
  if (!value) return [];

  const raw = String(value);
  if (!/<[a-z][^>]*>/i.test(raw)) {
    return raw
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((text) => ({ marker: null, runs: [{ text, bold: false, italic: false }] }));
  }

  const blocks: RichTextBlock[] = [];
  let runs: RichTextRun[] = [];
  // Counters, not booleans, so nested bold/italic survives inner tag closes.
  let bold = 0;
  let italic = 0;
  let heading = 0;
  // Open lists, so nested lists don't disturb a parent list's numbering.
  const lists: { ordered: boolean; count: number }[] = [];
  // Set by <li>; must survive the inner <p> TipTap writes inside <li>.
  let pendingMarker: string | null = null;

  const endBlock = () => {
    const normalized = normalizeRuns(runs);
    runs = [];
    if (!normalized.length) return;
    blocks.push({ marker: pendingMarker, runs: normalized });
    // Only a list item's first line gets the marker.
    pendingMarker = null;
  };

  for (const token of raw.split(/(<[^>]*>)/)) {
    if (!token) continue;

    if (token.startsWith("<")) {
      const match = /^<\s*(\/?)\s*([a-z][a-z0-9]*)/i.exec(token);
      if (!match) continue;
      const closing = match[1] === "/";
      const tag = match[2].toLowerCase();

      if (tag === "br") {
        endBlock();
      } else if (BOLD_TAGS.test(tag)) {
        bold = Math.max(0, bold + (closing ? -1 : 1));
      } else if (ITALIC_TAGS.test(tag)) {
        italic = Math.max(0, italic + (closing ? -1 : 1));
      } else if (tag === "ul" || tag === "ol") {
        endBlock();
        if (closing) lists.pop();
        else lists.push({ ordered: tag === "ol", count: 0 });
      } else if (BLOCK_TAGS.test(tag)) {
        endBlock();
        if (HEADING_TAGS.test(tag)) heading = Math.max(0, heading + (closing ? -1 : 1));
        if (tag === "li") {
          if (closing) {
            pendingMarker = null;
          } else {
            const list = lists[lists.length - 1];
            if (list) list.count += 1;
            pendingMarker = list?.ordered ? `${list.count}.` : BULLET_MARKER;
          }
        }
      }
      continue;
    }

    const text = decodeEntities(token).replace(/\s+/g, " ");
    if (text) runs.push({ text, bold: bold > 0 || heading > 0, italic: italic > 0 });
  }

  endBlock();
  return blocks;
}

/** Each block as one trimmed line, list markers included. */
export function richTextToLines(value?: string | null): string[] {
  return richTextToBlocks(value).map(
    (block) => (block.marker ? `${block.marker} ` : "") + block.runs.map((run) => run.text).join(""),
  );
}

/** The whole value as one flowing paragraph, all marks dropped. */
export function richTextToParagraph(value?: string | null): string {
  return richTextToLines(value).join(" ");
}

/** True when the field holds nothing a reader would see. */
export function isRichTextEmpty(value?: string | null): boolean {
  return richTextToBlocks(value).length === 0;
}
