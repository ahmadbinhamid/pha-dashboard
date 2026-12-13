import { useRef } from "react";
import { EmailBlockPreview } from "@/components/campaigns/EmailBlockPreview";
import { DESIGN_FONT_OPTIONS } from "@/config/emailBuilder";
import { useElementSize } from "@/hooks/useElementSize";
import type { EmailDesign } from "@/types/campaign";

interface EmailDesignThumbnailProps {
  design: EmailDesign;
}

// Gutter around the email inside the thumbnail, at full email scale.
const FRAME_PADDING = 24;

/** The real blocks drawn at full email width, scaled down to fit the tile. */
export function EmailDesignThumbnail({ design }: EmailDesignThumbnailProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { width } = useElementSize(ref);
  const { settings } = design;
  const fullWidth = settings.content_width + FRAME_PADDING * 2;
  const scale = width ? width / fullWidth : 0;
  const font = DESIGN_FONT_OPTIONS.find((f) => f.value === settings.font_family)?.stack;

  return (
    <div
      ref={ref}
      aria-hidden
      className="pointer-events-none relative h-40 w-full overflow-hidden whitespace-normal rounded-md font-normal select-none"
      style={{ background: settings.background_color }}
    >
      {scale ? (
        <div className="origin-top-left" style={{ width: fullWidth, padding: FRAME_PADDING, transform: `scale(${scale})` }}>
          <div
            className="email-canvas rounded-lg py-2"
            style={{ background: settings.content_background, color: settings.text_color, fontFamily: font }}
          >
            {design.blocks.map((block) => {
              // Same row box as the builder canvas, so coloured rows show.
              const p = block.props as { padding_y?: number; background?: string };
              return (
                <div key={block.id} style={{ padding: `${p.padding_y ?? 12}px 24px`, background: p.background || undefined }}>
                  <EmailBlockPreview block={block} />
                </div>
              );
            })}
          </div>
        </div>
      ) : null}
      <div
        className="absolute inset-x-0 bottom-0 h-10"
        style={{ background: `linear-gradient(to top, ${settings.background_color}, transparent)` }}
      />
    </div>
  );
}
