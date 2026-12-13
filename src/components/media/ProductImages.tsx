import { useEffect, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/context";
import { uploadAttachments } from "@/lib/api/products";
import type { Attachment } from "@/types/product";
import { ImageAltModal } from "@/components/media/ImageAltModal";
import { ProductImageAddTile } from "@/components/media/ProductImageAddTile";
import { ProductImageTile } from "@/components/media/ProductImageTile";
import { Loader2, Image as ImageIcon, Lightbulb } from "lucide-react";

interface ProductImagesProps {
  images: Attachment[];
  onChange: (images: Attachment[]) => void;
  onUploadingChange?: (uploading: boolean) => void;
}

// Cover tile + mini-grid, with direct device upload (no media-library modal).
export function ProductImages({ images, onChange, onUploadingChange }: ProductImagesProps) {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [draggingIdx, setDraggingIdx] = useState<number | null>(null);
  const [altImage, setAltImage] = useState<Attachment | null>(null);

  const queryClient = useQueryClient();
  const uploadMutation = useMutation({
    mutationFn: (files: File[]) => uploadAttachments(files),
    onSuccess: (res) => {
      const uploaded: Attachment[] = res.data ?? [];
      onChange([...images, ...uploaded]);
      void queryClient.invalidateQueries({ queryKey: ["attachments"] });
    },
    onError: (err: Error) => {
      toast({ title: "Upload failed", description: err.message, tone: "danger" });
    },
  });

  useEffect(() => {
    onUploadingChange?.(uploadMutation.isPending);
  }, [uploadMutation.isPending, onUploadingChange]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    uploadMutation.mutate(files);
    e.target.value = "";
  };

  const openPicker = () => fileInputRef.current?.click();

  const handleRemove = (idx: number) => onChange(images.filter((_, i) => i !== idx));

  const handleSetCover = (idx: number) => {
    if (idx === 0) return;
    const updated = [...images];
    const [item] = updated.splice(idx, 1);
    updated.unshift(item);
    onChange(updated);
    toast({ title: "Cover image updated", tone: "default" });
  };

  const handleDrop = (idx: number) => {
    if (draggingIdx === null || draggingIdx === idx) {
      setDraggingIdx(null);
      return;
    }
    const updated = [...images];
    const [item] = updated.splice(draggingIdx, 1);
    updated.splice(idx, 0, item);
    onChange(updated);
    setDraggingIdx(null);
  };

  const handleAltSaved = (updated: Attachment) =>
    onChange(images.map((img) => (img._id === updated._id ? updated : img)));

  const tileProps = (idx: number) => ({
    image: images[idx],
    onDragStart: () => setDraggingIdx(idx),
    onDrop: () => handleDrop(idx),
    onSetCover: () => handleSetCover(idx),
    onRemove: () => handleRemove(idx),
    onEditAlt: () => setAltImage(images[idx]),
  });

  return (
    <div className="space-y-3">
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/*"
        className="hidden"
        onChange={handleFileChange}
      />

      {images.length === 0 ? (
        <div className="space-y-3">
          <button
            type="button"
            onClick={openPicker}
            disabled={uploadMutation.isPending}
            className="flex w-full items-center gap-3 rounded-md border-2 border-dashed border-border bg-bg-2/30 px-4 py-6 text-left transition-colors hover:border-accent/40 hover:bg-bg-2/60 disabled:opacity-50"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-bg-2">
              {uploadMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin text-fg/40" />
              ) : (
                <ImageIcon className="h-4 w-4 text-fg/40" />
              )}
            </span>
            <span>
              <span className="block text-sm font-medium text-fg/75">
                {uploadMutation.isPending ? "Uploading…" : "Click to add images"}
              </span>
              <span className="mt-0.5 block text-xs text-fg/45">
                Drop files here or browse PNG, JPG up to 5MB
              </span>
            </span>
          </button>

          <div className="flex items-center gap-2 rounded-md border border-warn/30 bg-warn/10 px-3 py-2">
            <Lightbulb className="h-3.5 w-3.5 shrink-0 text-warn" />
            <p className="text-xs text-warn">The first image becomes the cover shown in listings.</p>
          </div>
        </div>
      ) : images.length === 1 ? (
        <div className="flex h-48 gap-2">
          <ProductImageTile {...tileProps(0)} isCover className="flex-1" />
          <ProductImageAddTile uploading={uploadMutation.isPending} onClick={openPicker} className="h-full w-28" />
        </div>
      ) : (
        <div className="flex h-56 gap-2">
          <ProductImageTile {...tileProps(0)} isCover className="h-full w-1/2" />
          <div className="grid h-full w-1/2 auto-rows-[4.5rem] grid-cols-3 content-start gap-2 overflow-y-auto pr-0.5">
            {images.slice(1).map((img, i) => (
              <ProductImageTile key={img._id || img.id || i + 1} {...tileProps(i + 1)} />
            ))}
            <ProductImageAddTile uploading={uploadMutation.isPending} onClick={openPicker} className="h-full" />
          </div>
        </div>
      )}

      {images.length > 0 && (
        <p className="text-xs text-fg/40">
          Drag to reorder, click ★ to set as cover, ALT to describe a photo
          (empty alt falls back to the product title).
        </p>
      )}

      <ImageAltModal image={altImage} onOpenChange={() => setAltImage(null)} onSaved={handleAltSaved} />
    </div>
  );
}
