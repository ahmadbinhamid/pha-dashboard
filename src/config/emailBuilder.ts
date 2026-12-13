// Email builder palette, block defaults and design options.

import {
  Clapperboard,
  Columns3,
  PanelBottom,
  PanelTop,
  Ticket,
  Timer,
  Heading,
  Image,
  Minus,
  MousePointerClick,
  MoveVertical,
  Share2,
  ShoppingBag,
  Stamp,
  Type,
} from "lucide-react";
import type {
  BlockType,
  DesignBlock,
  DesignFont,
  DesignSettings,
  LeafBlockType,
  PaletteItem,
  SocialNetwork,
} from "@/types/campaign";

export const BLOCK_PALETTE: PaletteItem[] = [
  { type: "header", label: "Header", hint: "Logo with menu links", icon: PanelTop },
  { type: "logo", label: "Logo", hint: "Your store logo", icon: Stamp },
  { type: "heading", label: "Heading", hint: "Big title text", icon: Heading },
  { type: "text", label: "Text", hint: "Paragraphs and lists", icon: Type },
  { type: "button", label: "Button", hint: "Call to action", icon: MousePointerClick },
  { type: "image", label: "Image", hint: "Banner or photo", icon: Image },
  { type: "products", label: "Products", hint: "Items from your catalogue", icon: ShoppingBag },
  { type: "columns", label: "Columns", hint: "1 to 4 side by side", icon: Columns3 },
  { type: "discount", label: "Discount code", hint: "A code to copy", icon: Ticket },
  { type: "countdown", label: "Countdown", hint: "Live timer to a date", icon: Timer },
  { type: "video", label: "Video", hint: "Linked video preview", icon: Clapperboard },
  { type: "social", label: "Social links", hint: "Facebook, Instagram…", icon: Share2 },
  { type: "divider", label: "Divider", hint: "A thin line", icon: Minus },
  { type: "spacer", label: "Spacer", hint: "Empty space", icon: MoveVertical },
  { type: "footer", label: "Footer", hint: "Address and links", icon: PanelBottom },
];

// Mirrors server DESIGN_LEAF_BLOCKS: what can go inside a column.
export const LEAF_BLOCK_TYPES: LeafBlockType[] = [
  "heading",
  "text",
  "button",
  "image",
  "divider",
  "spacer",
  "discount",
  "video",
  "countdown",
];

export const isLeafType = (type: BlockType): type is LeafBlockType => (LEAF_BLOCK_TYPES as BlockType[]).includes(type);

export const COLUMN_COUNT_OPTIONS = [
  { value: "1", label: "1" },
  { value: "2", label: "2" },
  { value: "3", label: "3" },
  { value: "4", label: "4" },
];

export const BLOCK_LABEL = Object.fromEntries(BLOCK_PALETTE.map((p) => [p.type, p.label])) as Record<BlockType, string>;

// Mirrors server DESIGN_FONTS: web-safe stacks that render in every client.
export const DESIGN_FONT_OPTIONS: { value: DesignFont; label: string; stack: string }[] = [
  { value: "arial", label: "Arial", stack: "Arial, Helvetica, sans-serif" },
  { value: "helvetica", label: "Helvetica", stack: "'Helvetica Neue', Helvetica, Arial, sans-serif" },
  { value: "verdana", label: "Verdana", stack: "Verdana, Geneva, sans-serif" },
  { value: "trebuchet", label: "Trebuchet", stack: "'Trebuchet MS', Tahoma, sans-serif" },
  { value: "georgia", label: "Georgia (serif)", stack: "Georgia, 'Times New Roman', serif" },
  { value: "times", label: "Times (serif)", stack: "'Times New Roman', Times, serif" },
];

export const SOCIAL_NETWORK_OPTIONS: { value: SocialNetwork; label: string }[] = [
  { value: "facebook", label: "Facebook" },
  { value: "instagram", label: "Instagram" },
  { value: "x", label: "X" },
  { value: "youtube", label: "YouTube" },
  { value: "tiktok", label: "TikTok" },
  { value: "linkedin", label: "LinkedIn" },
  { value: "website", label: "Website" },
];

export const ALIGN_OPTIONS = [
  { value: "left" as const, label: "Left" },
  { value: "center" as const, label: "Centre" },
  { value: "right" as const, label: "Right" },
];

export const HEADING_LEVEL_OPTIONS = [
  { value: "1", label: "Large" },
  { value: "2", label: "Medium" },
  { value: "3", label: "Small" },
];

export const PRODUCT_COLUMN_OPTIONS = [
  { value: "1", label: "1 per row" },
  { value: "2", label: "2 per row" },
  { value: "3", label: "3 per row" },
];

export const BRAND_ACCENT = "#f97316";

export const DEFAULT_DESIGN_SETTINGS: DesignSettings = {
  background_color: "#f4f4f5",
  content_background: "#ffffff",
  content_width: 600,
  font_family: "arial",
  text_color: "#333333",
  link_color: BRAND_ACCENT,
};

// Mirrors server DESIGN_LIMITS.
export const DESIGN_LIMITS = {
  maxBlocks: 60,
  maxColumnBlocks: 8,
  maxColumns: 4,
  maxNavLinks: 6,
  maxProducts: 6,
  minWidth: 480,
  maxWidth: 720,
};

export const DEFAULT_BLOCK_PROPS: { [T in BlockType]: Extract<DesignBlock, { type: T }>["props"] } = {
  heading: { text: "Your headline here", level: 2, align: "center" },
  text: { html: "<p>Write your message here. Use {{first_name}} to greet people by name.</p>", align: "left" },
  button: {
    label: "Shop now",
    url: "/",
    align: "center",
    bg_color: BRAND_ACCENT,
    text_color: "#ffffff",
    radius: 6,
    full_width: false,
  },
  image: { src: "", alt: "", link_url: "", width: 100, align: "center", radius: 0 },
  logo: { width: 140, align: "center" },
  divider: { color: "#e4e4e7", thickness: 1 },
  spacer: { height: 24 },
  products: { columns: 2, show_price: true, button_label: "View", accent_color: BRAND_ACCENT, items: [] },
  social: { align: "center", links: [{ network: "facebook", url: "" }, { network: "instagram", url: "" }] },
  columns: { gap: 16, columns: [{ blocks: [] }, { blocks: [] }] },
  discount: {
    title: "Your exclusive code",
    code: "SAVE10",
    subtitle: "Enter it at checkout. Ends Sunday.",
    align: "center",
    bg_color: "#fff7ed",
    text_color: "#18181b",
    border_color: BRAND_ACCENT,
  },
  video: { url: "", thumbnail: "", alt: "", caption: "Watch the video", width: 100, align: "center", radius: 8 },
  countdown: {
    end_at: null,
    label: "Sale ends in",
    expired_text: "Offer ended",
    align: "center",
    bg_color: "#18181b",
    text_color: "#ffffff",
  },
  header: {
    show_logo: true,
    logo_width: 140,
    links: [
      { label: "Shop", url: "/shop" },
      { label: "Contact", url: "/contact" },
    ],
    align: "center",
  },
  footer: {
    text: "{{store_name}}\nYou're getting this because you signed up for our emails.",
    links: [{ label: "Visit our store", url: "/" }],
    align: "center",
    color: "#71717a",
    font_size: 12,
  },
};

export const PREVIEW_WIDTHS = { desktop: 680, mobile: 375 };
export const BUILDER_DRAG_PREFIX = "palette:";
export const BUILDER_COLUMN_DROP_PREFIX = "column:";
