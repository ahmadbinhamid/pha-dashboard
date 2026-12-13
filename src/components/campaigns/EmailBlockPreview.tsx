import type { CSSProperties, ReactNode } from "react";
import { Clapperboard, ImageIcon, ShoppingBag, Timer } from "lucide-react";
import { EmailBlockPlaceholder } from "@/components/campaigns/EmailBlockPlaceholder";
import { EmailColumnDropZone } from "@/components/campaigns/EmailColumnDropZone";
import { countdownParts, youtubeThumbnail } from "@/lib/campaigns/emailDesign";
import { useOrgSettings } from "@/context/orgSettings";
import { DEFAULT_BLOCK_PROPS, SOCIAL_NETWORK_OPTIONS } from "@/config/emailBuilder";
import { Image } from "@/components/ui/Image";
import type { DesignBlock, LeafBlock } from "@/types/campaign";

interface EmailBlockPreviewProps {
  block: DesignBlock;
  // Columns render their children through this, so each stays selectable.
  renderChild?: (child: LeafBlock) => ReactNode;
  // Replaces the "pick products" prompt when products fill themselves.
  productsSource?: string;
}

const HEADING_SIZES = { 1: 30, 2: 24, 3: 19 } as const;
const NETWORK_LABEL = Object.fromEntries(SOCIAL_NETWORK_OPTIONS.map((o) => [o.value, o.label]));

// Colours here are the user's own design choices, so they are inline styles.
export function EmailBlockPreview({ block, renderChild, productsSource }: EmailBlockPreviewProps) {
  const { settings: org } = useOrgSettings();
  const justify = (align: string) => ({ display: "flex", justifyContent: { left: "flex-start", center: "center", right: "flex-end" }[align] });

  switch (block.type) {
    case "heading": {
      const p = block.props;
      const style: CSSProperties = {
        fontSize: p.font_size || HEADING_SIZES[p.level],
        color: p.color || undefined,
        textAlign: p.align,
        fontWeight: 700,
        lineHeight: 1.25,
      };
      return <div style={style}>{p.text || "Heading"}</div>;
    }
    case "text": {
      const p = block.props;
      const style: CSSProperties = { fontSize: p.font_size || 15, color: p.color || undefined, textAlign: p.align, lineHeight: 1.6 };
      return <div className="[&_a]:underline [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:mb-3 [&_p:last-child]:mb-0 [&_ul]:list-disc [&_ul]:pl-5" style={style} dangerouslySetInnerHTML={{ __html: p.html || "<p>Text</p>" }} />;
    }
    case "button": {
      const p = block.props;
      const style: CSSProperties = {
        background: p.bg_color,
        color: p.text_color,
        borderRadius: p.radius,
        padding: "13px 26px",
        fontWeight: 700,
        fontSize: 15,
        width: p.full_width ? "100%" : undefined,
        textAlign: "center",
      };
      return (
        <div style={justify(p.align)}>
          <span style={style}>{p.label || "Button"}</span>
        </div>
      );
    }
    case "image": {
      const p = block.props;
      if (!p.src) return <EmailBlockPlaceholder icon={ImageIcon} label="Add an image in the settings panel" />;
      return (
        <div style={justify(p.align)}>
          <Image src={p.src} alt={p.alt} style={{ width: `${p.width}%`, borderRadius: p.radius, display: "block" }} />
        </div>
      );
    }
    case "logo": {
      const p = block.props;
      return (
        <div style={justify(p.align)}>
          {org.logoUrl ? (
            <Image src={org.logoUrl} alt={org.storeName} style={{ width: p.width, display: "block" }} />
          ) : (
            <span style={{ fontSize: 22, fontWeight: 700 }}>{org.storeName}</span>
          )}
        </div>
      );
    }
    case "divider":
      return <div style={{ borderTop: `${block.props.thickness}px solid ${block.props.color}` }} />;
    case "spacer":
      return <div style={{ height: block.props.height }} />;
    case "products": {
      const p = block.props;
      if (productsSource || !p.items.length) {
        return <EmailBlockPlaceholder icon={ShoppingBag} label={productsSource ?? "Pick products in the settings panel"} />;
      }
      return (
        <div style={{ display: "grid", gridTemplateColumns: `repeat(${p.columns}, minmax(0, 1fr))`, gap: 16 }}>
          {p.items.map((item, i) => (
            <div key={`${item.title}-${i}`} style={{ fontSize: 14 }}>
              {item.image ? (
                <Image src={item.image} alt={item.title} style={{ width: "100%", borderRadius: 6, display: "block" }} />
              ) : (
                <EmailBlockPlaceholder icon={ShoppingBag} label="No photo" />
              )}
              <div style={{ marginTop: 8 }}>{item.title}</div>
              {p.show_price && item.price_label ? <div style={{ fontWeight: 700, margin: "4px 0 8px" }}>{item.price_label}</div> : null}
              {p.button_label ? <div style={{ color: p.accent_color, fontWeight: 700 }}>{p.button_label} →</div> : null}
            </div>
          ))}
        </div>
      );
    }
    case "social": {
      const p = block.props;
      return (
        <div style={{ textAlign: p.align, color: p.color || undefined, fontSize: 13, fontWeight: 700 }}>
          {p.links.map((l, i) => (
            <span key={`${l.network}-${i}`} style={{ margin: "0 8px", opacity: l.url ? 1 : 0.4 }}>
              {NETWORK_LABEL[l.network]}
            </span>
          ))}
        </div>
      );
    }
    case "columns":
      return (
        <div style={{ display: "grid", gridTemplateColumns: `repeat(${block.props.columns.length}, minmax(0, 1fr))`, gap: block.props.gap }}>
          {block.props.columns.map((col, i) => (
            <EmailColumnDropZone key={i} columnsId={block.id} index={i} empty={!col.blocks.length}>
              {col.blocks.map((child) => (
                <div key={child.id}>{renderChild ? renderChild(child) : <EmailBlockPreview block={child} productsSource={productsSource} />}</div>
              ))}
            </EmailColumnDropZone>
          ))}
        </div>
      );
    case "discount": {
      const p = block.props;
      return (
        <div style={justify(p.align)}>
          <div
            style={{
              border: `2px dashed ${p.border_color}`,
              background: p.bg_color,
              color: p.text_color,
              borderRadius: 8,
              padding: "18px 24px",
              textAlign: "center",
            }}
          >
            {p.title ? <div style={{ fontSize: 14, marginBottom: 6 }}>{p.title}</div> : null}
            <div style={{ fontFamily: "'Courier New', monospace", fontSize: 28, fontWeight: 700, letterSpacing: 3 }}>
              {p.code || "CODE"}
            </div>
            {p.subtitle ? <div style={{ fontSize: 12, marginTop: 6, opacity: 0.8 }}>{p.subtitle}</div> : null}
          </div>
        </div>
      );
    }
    case "video": {
      const p = block.props;
      const still = p.thumbnail || youtubeThumbnail(p.url);
      if (!p.url || !still) return <EmailBlockPlaceholder icon={Clapperboard} label="Add a YouTube link, or a link and a still image" />;
      return (
        <div>
          <div style={justify(p.align)}>
            <Image src={still} alt={p.alt} style={{ width: `${p.width}%`, borderRadius: p.radius, display: "block" }} />
          </div>
          <div style={{ marginTop: 8, fontSize: 14, fontWeight: 700, textAlign: p.align }}>▶ {p.caption || "Watch the video"}</div>
        </div>
      );
    }
    case "countdown": {
      const p = block.props;
      if (!p.end_at) return <EmailBlockPlaceholder icon={Timer} label="Pick when the countdown ends" />;
      const parts = countdownParts(p.end_at);
      return (
        <div>
          {p.label ? <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 8, textAlign: p.align }}>{p.label}</div> : null}
          <div style={justify(p.align)}>
            <div style={{ display: "flex", gap: 32, background: p.bg_color, color: p.text_color, borderRadius: 10, padding: "14px 36px" }}>
              {parts ? (
                parts.map((part) => (
                  <div key={part.label} style={{ textAlign: "center" }}>
                    <div style={{ fontSize: 34, fontWeight: 700, lineHeight: 1.1 }}>{part.value}</div>
                    <div style={{ fontSize: 11, letterSpacing: 2, opacity: 0.75 }}>{part.label}</div>
                  </div>
                ))
              ) : (
                <div style={{ fontSize: 22, fontWeight: 700 }}>{p.expired_text || "Offer ended"}</div>
              )}
            </div>
          </div>
        </div>
      );
    }
    case "header": {
      const p = block.props;
      return (
        <div>
          {p.show_logo ? (
            <div style={justify(p.align)}>
              {org.logoUrl ? (
                <Image src={org.logoUrl} alt={org.storeName} style={{ width: p.logo_width, display: "block" }} />
              ) : (
                <span style={{ fontSize: 22, fontWeight: 700 }}>{org.storeName}</span>
              )}
            </div>
          ) : null}
          {p.links.length ? (
            <div style={{ marginTop: 12, textAlign: p.align, fontSize: 13, fontWeight: 700, color: p.link_color || undefined }}>
              {p.links.map((l, i) => (
                <span key={`${l.label}-${i}`} style={{ margin: "0 10px" }}>
                  {l.label}
                </span>
              ))}
            </div>
          ) : null}
        </div>
      );
    }
    case "footer": {
      const p = block.props;
      return (
        <div style={{ textAlign: p.align, fontSize: p.font_size || 12, lineHeight: 1.6, color: p.color || DEFAULT_BLOCK_PROPS.footer.color, whiteSpace: "pre-line" }}>
          {p.text}
          {p.links.length ? (
            <div style={{ marginTop: 8 }}>
              {p.links.map((l, i) => (
                <span key={`${l.label}-${i}`} style={{ margin: "0 10px", fontWeight: 700 }}>
                  {l.label}
                </span>
              ))}
            </div>
          ) : null}
        </div>
      );
    }
    default:
      return null;
  }
}
