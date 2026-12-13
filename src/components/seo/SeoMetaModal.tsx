import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Modal, ModalContent, ModalDescription, ModalFooter, ModalHeader, ModalTitle } from "@/components/ui/Modal";
import { SeoMetaFields } from "@/components/seo/SeoMetaFields";
import { SlugField } from "@/components/seo/SlugField";
import { CATALOG_SEO_PATH, EMPTY_SEO_META } from "@/config/seo";
import { slugify } from "@/lib/seo/seoText";
import type { CatalogSeoPayload, SeoMeta, SeoMetaTarget } from "@/types/seo";

interface SeoMetaModalProps {
  target: SeoMetaTarget | null;
  onOpenChange: (open: boolean) => void;
  saving: boolean;
  canEdit: boolean;
  onSave: (payload: CatalogSeoPayload) => void;
}

/** Edits one product's or category's URL and search/social overrides. */
export function SeoMetaModal({ target, onOpenChange, saving, canEdit, onSave }: SeoMetaModalProps) {
  const [seo, setSeo] = useState<SeoMeta>(EMPTY_SEO_META);
  const [slug, setSlug] = useState("");

  useEffect(() => {
    if (!target) return;
    setSeo({ ...EMPTY_SEO_META, ...target.seo });
    setSlug(target.slug);
  }, [target]);

  const prefix = target ? `${CATALOG_SEO_PATH[target.kind]}/` : "/";
  const nextSlug = slugify(slug);
  const slugChanged = !!target && nextSlug !== target.slug;

  return (
    <Modal open={!!target} onOpenChange={onOpenChange}>
      <ModalContent className="max-w-2xl">
        <ModalHeader>
          <ModalTitle>{target?.name}</ModalTitle>
          <ModalDescription>Blank fields use the store's automatic text.</ModalDescription>
        </ModalHeader>
        <div className="max-h-[65vh] space-y-4 overflow-y-auto pr-1">
          {target ? (
            <>
              <SlugField
                value={slug}
                onChange={setSlug}
                savedSlug={target.slug}
                prefix={prefix}
                locked={target.slugLocked}
                disabled={!canEdit}
              />
              <SeoMetaFields
                value={seo}
                onChange={setSeo}
                fallbackTitle={target.name}
                fallbackDescription={target.fallbackDescription}
                path={`${prefix}${nextSlug || target.slug}`}
                disabled={!canEdit}
              />
            </>
          ) : null}
        </div>
        <ModalFooter>
          <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>
            {canEdit ? "Cancel" : "Close"}
          </Button>
          {canEdit ? (
            <Button
              type="button"
              variant="primary"
              disabled={saving || (slugChanged && !nextSlug)}
              onClick={() => onSave(slugChanged ? { ...seo, slug: nextSlug } : seo)}
            >
              {saving ? "Saving…" : "Save"}
            </Button>
          ) : null}
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
