import { Loader2, Plus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/utils/cn";

interface ProductImageAddTileProps {
  uploading: boolean;
  onClick: () => void;
  className?: string;
}

/** Dashed "Add" tile that opens the file picker. */
export function ProductImageAddTile({ uploading, onClick, className }: ProductImageAddTileProps) {
  return (
    <Button
      type="button"
      variant="ghost"
      onClick={onClick}
      disabled={uploading}
      title="Add images"
      className={cn(
        "flex-col gap-1 rounded-md border-2 border-dashed border-border bg-bg-2/40 p-0 font-normal text-fg/40 hover:border-accent/40 hover:bg-bg-2 hover:text-fg/60",
        className,
      )}
    >
      {uploading ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <>
          <Plus className="h-4 w-4" />
          <span className="text-3xs leading-none">Add</span>
        </>
      )}
    </Button>
  );
}
