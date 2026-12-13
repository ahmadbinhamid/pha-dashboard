import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import {
  Modal,
  ModalContent,
  ModalHeader,
  ModalFooter,
  ModalTitle,
  ModalDescription,
} from "@/components/ui/Modal";
import { useToast } from "@/context";
import { updateAttachmentAlt } from "@/lib/api/products";
import { IMAGE_ALT_MAX_LENGTH } from "@/config/productOptions";
import type { Attachment } from "@/types/product";

interface ImageAltModalProps {
  image: Attachment | null;
  onOpenChange: (open: boolean) => void;
  onSaved: (image: Attachment) => void;
}

// Alt saves on the attachment itself, so it applies before the product saves.
export function ImageAltModal({ image, onOpenChange, onSaved }: ImageAltModalProps) {
  const { toast } = useToast();
  const [alt, setAlt] = useState("");

  useEffect(() => {
    if (image) setAlt(image.alt ?? "");
  }, [image]);

  const saveMutation = useMutation({
    mutationFn: ({ id, value }: { id: string; value: string }) => updateAttachmentAlt(id, value),
    onSuccess: (res) => {
      if (image) onSaved({ ...image, alt: res.data?.alt ?? alt.trim() });
      toast({ title: "Alt text saved", tone: "success" });
      onOpenChange(false);
    },
    onError: (err: Error) => {
      toast({ title: "Could not save alt text", description: err.message, tone: "danger" });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (image) saveMutation.mutate({ id: image._id || image.id, value: alt.trim() });
  };

  return (
    <Modal open={!!image} onOpenChange={(open) => !open && onOpenChange(false)}>
      {image && (
        <ModalContent className="max-w-md">
          <form onSubmit={handleSubmit}>
            <ModalHeader>
              <ModalTitle>Image alt text</ModalTitle>
              <ModalDescription>
                Describes the photo for screen readers and search engines.
              </ModalDescription>
            </ModalHeader>
            <FormField
              label="Alt text"
              htmlFor="image-alt"
              hint="Leave empty to use the product title."
              aside={`${alt.length}/${IMAGE_ALT_MAX_LENGTH}`}
            >
              <Input
                id="image-alt"
                value={alt}
                maxLength={IMAGE_ALT_MAX_LENGTH}
                placeholder="e.g. Front brake pad set, driver side"
                onChange={(e) => setAlt(e.target.value)}
                autoFocus
              />
            </FormField>
            <ModalFooter>
              <Button
                type="button"
                variant="secondary"
                disabled={saveMutation.isPending}
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saveMutation.isPending}>
                {saveMutation.isPending ? "Saving…" : "Save"}
              </Button>
            </ModalFooter>
          </form>
        </ModalContent>
      )}
    </Modal>
  );
}
