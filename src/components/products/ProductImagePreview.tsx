import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { Expand } from "lucide-react";
import { Image } from "@/components/ui/Image";
import { ImageViewerModal } from "@/components/media/ImageViewerModal";
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/Popover";
import type { Attachment } from "@/types/product";

interface ProductImagePreviewProps {
  images: Attachment[];
  alt: string;
  children: ReactNode;
  // Popover side; table rows use "right", grid cards "top".
  side?: "top" | "right" | "bottom" | "left";
}

// Marks the thumbnail and its preview, so a row/card can ignore their clicks.
export const IMAGE_PREVIEW_ATTR = "data-image-preview";

/** True when a click came from a product photo or its hover preview. */
export function isImagePreviewClick(e: MouseEvent) {
  const target = e.target as Element | null;
  // A portalled preview isn't inside the row's DOM even though React bubbles it.
  return !!target?.closest(`[${IMAGE_PREVIEW_ATTR}]`) || !(e.currentTarget as Node).contains(target);
}

// Short delays so sweeping the cursor down the list doesn't flash previews.
const OPEN_DELAY_MS = 250;
const CLOSE_DELAY_MS = 100;

/** Hover a thumbnail for a large preview; click opens the full lightbox. */
export function ProductImagePreview({ images, alt, children, side = "right" }: ProductImagePreviewProps) {
  const [hoverOpen, setHoverOpen] = useState(false);
  const [viewerOpen, setViewerOpen] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const cover = images[0];

  useEffect(() => () => window.clearTimeout(timer.current), []);

  if (!cover?.url) return <>{children}</>;

  function schedule(open: boolean) {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setHoverOpen(open), open ? OPEN_DELAY_MS : CLOSE_DELAY_MS);
  }

  // Portal clicks still bubble to the row in React, so stop them here.
  function openViewer(e: MouseEvent) {
    e.stopPropagation();
    window.clearTimeout(timer.current);
    setHoverOpen(false);
    setViewerOpen(true);
  }

  return (
    <>
      <Popover open={hoverOpen && !viewerOpen} onOpenChange={setHoverOpen}>
        <PopoverAnchor asChild>
          <button
            type="button"
            aria-label={`View photos of ${alt}`}
            {...{ [IMAGE_PREVIEW_ATTR]: "" }}
            className="relative block h-full w-full cursor-zoom-in"
            onMouseEnter={() => schedule(true)}
            // Hover only: focus returns here when the lightbox closes.
            onMouseLeave={() => schedule(false)}
            onClick={openViewer}
          >
            {children}
          </button>
        </PopoverAnchor>
        <PopoverContent
          side={side}
          align="start"
          {...{ [IMAGE_PREVIEW_ATTR]: "" }}
          className="w-80 p-2"
          onOpenAutoFocus={(e) => e.preventDefault()}
          // Moving onto the preview keeps it open, so it can be clicked.
          onMouseEnter={() => schedule(true)}
          onMouseLeave={() => schedule(false)}
        >
          <button type="button" onClick={openViewer} className="block w-full cursor-zoom-in text-left">
            <Image priority src={cover.url} alt={alt} className="aspect-square w-full rounded-lg bg-bg-2 object-contain" />
            <span className="mt-2 flex items-center gap-1.5 px-1 text-xs text-fg/55">
              <Expand className="h-3.5 w-3.5" />
              {images.length > 1 ? `Click to view all ${images.length} photos` : "Click to view full size"}
            </span>
          </button>
        </PopoverContent>
      </Popover>
      <ImageViewerModal images={images} open={viewerOpen} onOpenChange={setViewerOpen} initialIndex={0} />
    </>
  );
}
