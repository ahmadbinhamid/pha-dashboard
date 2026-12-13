import { DEFAULT_BLOCK_PROPS, DEFAULT_DESIGN_SETTINGS } from "@/config/emailBuilder";
import type { BlockType, ColumnsProps, DesignBlock, EmailDesign, LeafBlock, LeafBlockType } from "@/types/campaign";

export const newBlockId = () => Math.random().toString(36).slice(2, 10);

export function createBlock<T extends BlockType>(type: T): Extract<DesignBlock, { type: T }> {
  const props = structuredClone(DEFAULT_BLOCK_PROPS[type]);
  return { id: newBlockId(), type, props } as Extract<DesignBlock, { type: T }>;
}

export const createLeafBlock = (type: LeafBlockType) => createBlock(type) as LeafBlock;

/** Deep copy with fresh ids, so a duplicate never shares keys. */
export function cloneBlock<B extends DesignBlock>(block: B): B {
  const copy = structuredClone(block);
  copy.id = newBlockId();
  if (copy.type === "columns") {
    copy.props.columns.forEach((col) => col.blocks.forEach((b) => (b.id = newBlockId())));
  }
  return copy;
}

/** Re-ids every block, e.g. when a template is applied twice. */
export const cloneDesign = (design: EmailDesign): EmailDesign => ({
  settings: { ...DEFAULT_DESIGN_SETTINGS, ...design.settings },
  blocks: design.blocks.map(cloneBlock),
});

export const emptyDesign = (): EmailDesign => ({ settings: { ...DEFAULT_DESIGN_SETTINGS }, blocks: [] });

/** Fills settings a saved or API-made design left out, keeping its ids. */
export const normalizeDesign = (design: Partial<EmailDesign> | null | undefined): EmailDesign => ({
  settings: { ...DEFAULT_DESIGN_SETTINGS, ...design?.settings },
  blocks: (design?.blocks ?? []).map(withDefaultProps),
});

/** Older saves can lack props or column blocks; defaults fill the gaps. */
function withDefaultProps<B extends DesignBlock>(block: B): B {
  const props = { ...structuredClone(DEFAULT_BLOCK_PROPS[block.type]), ...block.props };
  if (block.type !== "columns") return { ...block, props };
  const columns = (props as ColumnsProps).columns.map((c) => ({ ...c, blocks: (c.blocks ?? []).map(withDefaultProps) }));
  return { ...block, props: { ...props, columns } };
}

/** Campaigns written before the builder become one text block. */
export function designFromHtml(html: string): EmailDesign {
  const design = emptyDesign();
  if (html.trim()) design.blocks.push({ ...createBlock("text"), props: { html, align: "left" } });
  return design;
}

export function moveItem<T>(list: T[], from: number, to: number): T[] {
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

/** Finds a block at the top level or inside a column. */
export function findBlock(design: EmailDesign, id: string): DesignBlock | null {
  for (const block of design.blocks) {
    if (block.id === id) return block;
    if (block.type === "columns") {
      for (const col of block.props.columns) {
        const hit = col.blocks.find((b) => b.id === id);
        if (hit) return hit;
      }
    }
  }
  return null;
}

/** Returns a design with block `id` replaced, wherever it lives. */
export function replaceBlock(design: EmailDesign, id: string, next: DesignBlock): EmailDesign {
  const blocks = design.blocks.map((block) => {
    if (block.id === id) return next;
    if (block.type !== "columns") return block;
    const columns = block.props.columns.map((col) => ({
      blocks: col.blocks.map((b) => (b.id === id ? (next as LeafBlock) : b)),
    }));
    return { ...block, props: { ...block.props, columns } };
  });
  return { ...design, blocks };
}

export function removeBlock(design: EmailDesign, id: string): EmailDesign {
  const blocks = design.blocks
    .filter((b) => b.id !== id)
    .map((block) => {
      if (block.type !== "columns") return block;
      const columns = block.props.columns.map((col) => ({ blocks: col.blocks.filter((b) => b.id !== id) }));
      return { ...block, props: { ...block.props, columns } };
    });
  return { ...design, blocks };
}

/** Resizes to `count` columns; blocks from dropped columns join the last. */
export function setColumnCount(props: ColumnsProps, count: number): ColumnsProps {
  const columns = props.columns.slice(0, count).map((c) => ({ blocks: [...c.blocks] }));
  while (columns.length < count) columns.push({ blocks: [] });
  const spill = props.columns.slice(count).flatMap((c) => c.blocks);
  columns[count - 1].blocks.push(...spill);
  return { ...props, columns };
}

/** Puts `leaf` at the end of column `index` of columns block `columnsId`. */
export function addToColumn(design: EmailDesign, columnsId: string, index: number, leaf: LeafBlock): EmailDesign {
  const blocks = design.blocks.map((block) => {
    if (block.id !== columnsId || block.type !== "columns") return block;
    const columns = block.props.columns.map((col, i) => (i === index ? { blocks: [...col.blocks, leaf] } : col));
    return { ...block, props: { ...block.props, columns } };
  });
  return { ...design, blocks };
}

/** Moves a top-level leaf block into a column, keeping its id. */
export function moveIntoColumn(design: EmailDesign, blockId: string, columnsId: string, index: number): EmailDesign {
  const block = design.blocks.find((b) => b.id === blockId);
  if (!block || block.id === columnsId) return design;
  const without = { ...design, blocks: design.blocks.filter((b) => b.id !== blockId) };
  return addToColumn(without, columnsId, index, block as LeafBlock);
}

/** YouTube's own still for a watch, share or Shorts link; null otherwise. */
export function youtubeThumbnail(url: string): string | null {
  const m = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/);
  return m ? `https://img.youtube.com/vi/${m[1]}/hqdefault.jpg` : null;
}

/** Days, hours and minutes left, or null once the end has passed. */
export function countdownParts(endAt: string, now = Date.now()) {
  let secs = Math.floor((new Date(endAt).getTime() - now) / 1000);
  if (!(secs > 0)) return null;
  return (
    [
      ["DAYS", 86400],
      ["HRS", 3600],
      ["MINS", 60],
    ] as const
  ).map(([label, size]) => {
    const value = Math.floor(secs / size);
    secs -= value * size;
    return { label, value: String(Math.min(value, 99)).padStart(2, "0") };
  });
}
