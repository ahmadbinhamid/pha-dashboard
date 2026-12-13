// Built-in starter designs; ids are replaced when one is applied.

import { DAY_MS } from "@/utils/dateTime";
import { BRAND_ACCENT, DEFAULT_DESIGN_SETTINGS } from "@/config/emailBuilder";
import type { DesignBlock, LeafBlock, StarterTemplate } from "@/types/campaign";

const social = {
  id: "social",
  type: "social" as const,
  props: {
    align: "center" as const,
    links: [
      { network: "facebook" as const, url: "" },
      { network: "instagram" as const, url: "" },
    ],
  },
};


// Builders for the starters below; ids only need to be unique per design.
const header = (id = "header"): DesignBlock => ({
  id,
  type: "header",
  props: {
    show_logo: true,
    logo_width: 130,
    links: [
      { label: "Shop", url: "/shop" },
      { label: "Contact", url: "/contact" },
    ],
    align: "center",
    padding_y: 20,
  },
});

const footer = (id = "footer"): DesignBlock => ({
  id,
  type: "footer",
  props: {
    text: "{{store_name}} · {{store_phone}}\nQuestions? Just reply to this email.",
    links: [{ label: "Visit our store", url: "/" }],
    align: "center",
    font_size: 12,
    padding_y: 24,
  },
});

const heading = (id: string, text: string, extra: Partial<Extract<LeafBlock, { type: "heading" }>["props"]> = {}): LeafBlock => ({
  id,
  type: "heading",
  props: { text, level: 1, align: "center", ...extra },
});

const text = (id: string, html: string, extra: Partial<Extract<LeafBlock, { type: "text" }>["props"]> = {}): LeafBlock => ({
  id,
  type: "text",
  props: { html, align: "center", ...extra },
});

const button = (id: string, label: string, url: string, full_width = false): LeafBlock => ({
  id,
  type: "button",
  props: { label, url, align: "center", bg_color: BRAND_ACCENT, text_color: "#ffffff", radius: 6, full_width },
});

const discount = (id: string, code: string, title: string, subtitle: string): LeafBlock => ({
  id,
  type: "discount",
  props: { title, code, subtitle, align: "center", bg_color: "#fff7ed", text_color: "#18181b", border_color: BRAND_ACCENT },
});

// A week out, so a starter's timer isn't already over when picked.
const inAWeek = () => new Date(Date.now() + 7 * DAY_MS).toISOString();

const products = (id: string, columns: 1 | 2 | 3, label = "View"): DesignBlock => ({
  id,
  type: "products",
  props: { columns, show_price: true, button_label: label, accent_color: BRAND_ACCENT, items: [] },
});

const banner = (id: string, alt: string): LeafBlock => ({
  id,
  type: "image",
  props: { src: "", alt, link_url: "/shop", width: 100, align: "center", radius: 8 },
});

export const STARTER_TEMPLATES: StarterTemplate[] = [
  {
    key: "newsletter",
    name: "Monthly newsletter",
    description: "Logo, intro, featured story, products and a sign-off",
    design: {
      settings: { ...DEFAULT_DESIGN_SETTINGS },
      blocks: [
        { id: "logo", type: "logo", props: { width: 140, align: "center", padding_y: 20 } },
        { id: "h1", type: "heading", props: { text: "What's new this month", level: 1, align: "center" } },
        {
          id: "intro",
          type: "text",
          props: {
            html: "<p>Hi {{first_name}},</p><p>Here's a quick roundup of new stock, workshop tips and offers from the team.</p>",
            align: "left",
          },
        },
        { id: "img", type: "image", props: { src: "", alt: "Featured", link_url: "/", width: 100, align: "center", radius: 8 } },
        { id: "h2", type: "heading", props: { text: "Fresh in store", level: 2, align: "left" } },
        {
          id: "products",
          type: "products",
          props: { columns: 2, show_price: true, button_label: "View", accent_color: BRAND_ACCENT, items: [] },
        },
        {
          id: "cta",
          type: "button",
          props: {
            label: "Browse the shop",
            url: "/shop",
            align: "center",
            bg_color: BRAND_ACCENT,
            text_color: "#ffffff",
            radius: 6,
            full_width: false,
          },
        },
        { id: "div", type: "divider", props: { color: "#e4e4e7", thickness: 1 } },
        social,
      ],
    },
  },
  {
    key: "sale",
    name: "Sale announcement",
    description: "Bold coloured header, offer, code and a big button",
    design: {
      settings: { ...DEFAULT_DESIGN_SETTINGS, background_color: "#18181b" },
      blocks: [
        { id: "logo", type: "logo", props: { width: 120, align: "center", padding_y: 20 } },
        {
          id: "h1",
          type: "heading",
          props: { text: "20% OFF EVERYTHING", level: 1, align: "center", color: "#ffffff", font_size: 36, background: BRAND_ACCENT, padding_y: 32 },
        },
        {
          id: "copy",
          type: "text",
          props: {
            html: "<p>Hi {{first_name}}, our biggest sale of the season is on now. Use code <strong>SAVE20</strong> at checkout.</p>",
            align: "center",
            font_size: 17,
          },
        },
        {
          id: "cta",
          type: "button",
          props: {
            label: "Shop the sale",
            url: "/shop",
            align: "center",
            bg_color: "#18181b",
            text_color: "#ffffff",
            radius: 4,
            full_width: true,
          },
        },
        { id: "fine", type: "text", props: { html: "<p>Ends Sunday at midnight. Excludes gift cards.</p>", align: "center", font_size: 12, color: "#71717a" } },
      ],
    },
  },
  {
    key: "arrivals",
    name: "New arrivals",
    description: "Showcase a grid of products straight from your catalogue",
    design: {
      settings: { ...DEFAULT_DESIGN_SETTINGS },
      blocks: [
        { id: "logo", type: "logo", props: { width: 140, align: "center", padding_y: 20 } },
        { id: "h1", type: "heading", props: { text: "Just landed", level: 1, align: "center" } },
        { id: "copy", type: "text", props: { html: "<p>Hand-picked parts that arrived this week.</p>", align: "center" } },
        {
          id: "products",
          type: "products",
          props: { columns: 3, show_price: true, button_label: "Shop", accent_color: BRAND_ACCENT, items: [] },
        },
        social,
      ],
    },
  },
  {
    key: "letter",
    name: "Simple letter",
    description: "Plain, personal note: just text and a signature",
    design: {
      settings: { ...DEFAULT_DESIGN_SETTINGS, font_family: "georgia" },
      blocks: [
        {
          id: "copy",
          type: "text",
          props: { html: "<p>Hi {{first_name}},</p><p>Write your note here.</p><p>Cheers,<br>The team</p>", align: "left" },
        },
      ],
    },
  },
  {
    key: "welcome",
    name: "Welcome",
    description: "Greets a new subscriber with a first-order code",
    design: {
      settings: { ...DEFAULT_DESIGN_SETTINGS },
      blocks: [
        header(),
        heading("h1", "Welcome aboard, {{first_name|there}}!"),
        text("copy", "<p>Thanks for joining. Expect new stock, fitting tips and member-only deals, never spam.</p>"),
        discount("code", "WELCOME10", "Here's 10% off your first order", "Enter it at checkout. One use per customer."),
        button("cta", "Start shopping", "/shop"),
        footer(),
      ],
    },
  },
  {
    key: "flash_sale",
    name: "Flash sale with countdown",
    description: "Live timer, a code and one big button",
    design: {
      settings: { ...DEFAULT_DESIGN_SETTINGS },
      blocks: [
        header(),
        heading("h1", "48-hour flash sale", { font_size: 34 }),
        {
          id: "timer",
          type: "countdown",
          props: { end_at: inAWeek(), label: "Ends in", expired_text: "This sale has ended", align: "center", bg_color: "#18181b", text_color: "#ffffff" },
        },
        discount("code", "FLASH15", "15% off sitewide", "Excludes clearance items."),
        button("cta", "Shop the sale", "/shop", true),
        footer(),
      ],
    },
  },
  {
    key: "cart_reminder",
    name: "Cart reminder",
    description: "Nudge someone back to the parts they left behind",
    design: {
      settings: { ...DEFAULT_DESIGN_SETTINGS },
      blocks: [
        { id: "logo", type: "logo", props: { width: 130, align: "center", padding_y: 20 } },
        heading("h1", "Still need these parts?"),
        text("copy", "<p>Hi {{first_name|there}}, you left a few things in your cart. We've saved them for you.</p>"),
        products("items", 1, "View part"),
        button("cta", "Return to my cart", "/cart"),
        footer(),
      ],
    },
  },
  {
    key: "back_in_stock",
    name: "Back in stock",
    description: "Let people know a popular part has returned",
    design: {
      settings: { ...DEFAULT_DESIGN_SETTINGS },
      blocks: [
        { id: "logo", type: "logo", props: { width: 130, align: "center", padding_y: 20 } },
        heading("h1", "It's back in stock"),
        text("copy", "<p>The part you asked about has just arrived. Stock is limited, so grab it while it's here.</p>"),
        products("items", 1, "Buy now"),
        footer(),
      ],
    },
  },
  {
    key: "thank_you",
    name: "Thanks for your order",
    description: "A warm post-purchase note asking for a review",
    design: {
      settings: { ...DEFAULT_DESIGN_SETTINGS },
      blocks: [
        { id: "logo", type: "logo", props: { width: 130, align: "center", padding_y: 20 } },
        heading("h1", "Thanks, {{first_name|there}}!"),
        text("copy", "<p>We hope your parts arrived safely and the job went smoothly. A quick review helps other mechanics and DIYers choose with confidence.</p>"),
        button("cta", "Leave a review", "/"),
        footer(),
      ],
    },
  },
  {
    key: "win_back",
    name: "We miss you",
    description: "Win back customers who haven't ordered in a while",
    design: {
      settings: { ...DEFAULT_DESIGN_SETTINGS },
      blocks: [
        header(),
        heading("h1", "It's been a while, {{first_name|there}}"),
        text("copy", "<p>A lot has changed since your last visit: new brands, faster shipping and a bigger range. Here's something to welcome you back.</p>"),
        discount("code", "COMEBACK", "$15 off orders over $100", "Valid for 14 days."),
        button("cta", "See what's new", "/shop"),
        footer(),
      ],
    },
  },
  {
    key: "trade",
    name: "Trade account offer",
    description: "Three-column benefits for workshops and fleets",
    design: {
      settings: { ...DEFAULT_DESIGN_SETTINGS },
      blocks: [
        header(),
        heading("h1", "Open a trade account"),
        text("copy", "<p>Workshops, fleets and mechanics get trade pricing and 30-day accounts.</p>"),
        {
          id: "perks",
          type: "columns",
          props: {
            gap: 16,
            columns: [
              { blocks: [heading("p1h", "Trade pricing", { level: 3 }), text("p1t", "<p>Sharper prices on every order.</p>", { font_size: 14 })] },
              { blocks: [heading("p2h", "30-day terms", { level: 3 }), text("p2t", "<p>Pay monthly on one invoice.</p>", { font_size: 14 })] },
              { blocks: [heading("p3h", "Priority stock", { level: 3 }), text("p3t", "<p>First call on hard-to-find parts.</p>", { font_size: 14 })] },
            ],
          },
        },
        button("cta", "Apply in 2 minutes", "/contact"),
        footer(),
      ],
    },
  },
  {
    key: "how_to",
    name: "How-to video",
    description: "Share a fitting guide or workshop tip on video",
    design: {
      settings: { ...DEFAULT_DESIGN_SETTINGS },
      blocks: [
        header(),
        heading("h1", "Workshop tip of the month"),
        {
          id: "video",
          type: "video",
          props: { url: "", thumbnail: "", alt: "Video still", caption: "Watch the guide", width: 100, align: "center", radius: 8 },
        },
        text("copy", "<p>A step-by-step guide that takes about ten minutes. Everything you need is linked below.</p>"),
        button("cta", "Shop the parts", "/shop"),
        footer(),
      ],
    },
  },
  {
    key: "seasonal",
    name: "Seasonal promotion",
    description: "Holiday banner, two offers and a shipping cut-off timer",
    design: {
      settings: { ...DEFAULT_DESIGN_SETTINGS },
      blocks: [
        header(),
        banner("banner", "Holiday sale"),
        heading("h1", "Gifts for every car lover"),
        {
          id: "offers",
          type: "columns",
          props: {
            gap: 16,
            columns: [
              { blocks: [banner("o1i", "Offer one"), heading("o1h", "Detailing kits", { level: 3 }), button("o1b", "Shop kits", "/shop")] },
              { blocks: [banner("o2i", "Offer two"), heading("o2h", "Tools and gear", { level: 3 }), button("o2b", "Shop tools", "/shop")] },
            ],
          },
        },
        {
          id: "cutoff",
          type: "countdown",
          props: { end_at: inAWeek(), label: "Order by for delivery in time", expired_text: "Cut-off has passed", align: "center", bg_color: "#14532d", text_color: "#ffffff" },
        },
        footer(),
      ],
    },
  },
  {
    key: "clearance",
    name: "Clearance",
    description: "Dark, punchy layout with a product grid",
    design: {
      settings: { ...DEFAULT_DESIGN_SETTINGS, background_color: "#18181b" },
      blocks: [
        { id: "logo", type: "logo", props: { width: 120, align: "center", padding_y: 20 } },
        heading("h1", "CLEARANCE: UP TO 50% OFF", { color: "#ffffff", font_size: 32, background: "#18181b", padding_y: 28 }),
        text("copy", "<p>End-of-line stock at its lowest price. When it's gone, it's gone.</p>"),
        products("items", 3, "Grab it"),
        button("cta", "Shop clearance", "/shop", true),
        footer(),
      ],
    },
  },
  {
    key: "event",
    name: "In-store event",
    description: "Invite locals to a sale day, demo or meet-up",
    design: {
      settings: { ...DEFAULT_DESIGN_SETTINGS },
      blocks: [
        header(),
        heading("h1", "You're invited"),
        text("copy", "<p>Join us in store for live demos, a sausage sizzle and one-day-only prices.</p>"),
        {
          id: "details",
          type: "columns",
          props: {
            gap: 16,
            columns: [
              { blocks: [heading("wh", "When", { level: 3 }), text("wt", "<p>Saturday, 9am to 1pm</p>")] },
              { blocks: [heading("rh", "Where", { level: 3 }), text("rt", "<p>Our store. Plenty of parking.</p>")] },
            ],
          },
        },
        button("cta", "Get directions", "/contact"),
        footer(),
      ],
    },
  },
  {
    key: "spotlight",
    name: "Product spotlight",
    description: "One hero product with its key specs side by side",
    design: {
      settings: { ...DEFAULT_DESIGN_SETTINGS },
      blocks: [
        header(),
        banner("hero", "Featured product"),
        heading("h1", "Meet our best seller"),
        text("copy", "<p>Why customers keep coming back for it, in two sentences.</p>"),
        {
          id: "specs",
          type: "columns",
          props: {
            gap: 16,
            columns: [
              { blocks: [heading("s1h", "Fits", { level: 3 }), text("s1t", "<p>List the makes and models.</p>", { font_size: 14 })] },
              { blocks: [heading("s2h", "Warranty", { level: 3 }), text("s2t", "<p>12 months, Australia-wide.</p>", { font_size: 14 })] },
            ],
          },
        },
        button("cta", "View product", "/shop"),
        footer(),
      ],
    },
  },
];
