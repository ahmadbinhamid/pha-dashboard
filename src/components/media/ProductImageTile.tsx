import { Star, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Image } from "@/components/ui/Image";
import { cn } from "@/utils/cn";
import type { Attachment } from "@/types/product";

interface ProductImageTileProps {
  image: Attachment;
  isCover?: boolean;
  onDragStart: () => void;
  onDrop: () => void;
  onSetCover?: () => void;
  onRemove: () => void;
  onEditAlt: () => void;
  className?: string;
}

const CORNER = "absolute top-1.5 h-5 w-5 rounded-full bg-card p-0 ring-1 ring-border";
const REVEAL = "opacity-0 transition-opacity focus-visible:opacity-100 group-hover:opacity-100";

/** One draggable product photo with its cover, remove and alt controls. */
export function ProductImageTile({
  image,
  isCover = false,
  onDragStart,
  onDrop,
  onSetCover,
  onRemove,
  onEditAlt,
  className,
}: ProductImageTileProps) {
  return (
    <div
      draggable
      onDragStart={onDragStart}
      onDragOver={(e) => e.preventDefault()}
      onDrop={onDrop}
      className={cn(
        "group relative cursor-move overflow-hidden rounded-md border border-border bg-bg-2 transition-colors hover:border-accent/50",
        className,
      )}
    >
      <Image
        src={image.url}
        alt={image.alt || image.original_name || image.file_name}
        className="h-full w-full object-contain p-1"
        draggable={false}
      />
      {isCover ? (
        <>
          <span className="absolute bottom-1.5 left-1.5 rounded bg-black/60 px-1.5 py-0.5 text-3xs font-medium leading-none text-white">
            Cover
          </span>
          <span className={cn(CORNER, "left-1.5 flex items-center justify-center")}>
            <Star className="h-2.5 w-2.5 fill-accent text-accent" />
          </span>
        </>
      ) : (
        <Button type="button" variant="secondary" size="icon" onClick={onSetCover} title="Set as cover" className={cn(CORNER, REVEAL, "left-1.5")}>
          <Star className="h-2.5 w-2.5 text-warn" />
        </Button>
      )}
      <Button type="button" variant="secondary" size="icon" onClick={onRemove} title="Remove" className={cn(CORNER, REVEAL, "right-1.5")}>
        <X className="h-3 w-3 text-danger" />
      </Button>
      <Button
        type="button"
        variant="secondary"
        size="inline"
        onClick={onEditAlt}
        title={image.alt ? `Alt: ${image.alt}` : "Add alt text"}
        className={cn(
          "absolute bottom-1.5 right-1.5 rounded-full px-1.5 py-0.5 text-3xs leading-none transition-opacity",
          image.alt ? "text-accent" : REVEAL,
        )}
      >
        ALT
      </Button>
    </div>
  );
}
