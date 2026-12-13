import { useState } from "react";
import { Globe } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { SeoMetaModal } from "@/components/seo/SeoMetaModal";
import { EMPTY_SEO_META } from "@/config/seo";
import { PERMISSIONS } from "@/config/permissions";
import { useCatalogSeoSave } from "@/hooks/useCatalogSeoSave";
import { useMyAccess } from "@/hooks/useMyAccess";
import { stripHtml } from "@/lib/seo/seoText";
import type { Category } from "@/types/product";

interface CategorySeoButtonProps {
  category: Category;
}

/** Row action opening the category's URL and search text editor. */
export function CategorySeoButton({ category }: CategorySeoButtonProps) {
  const { can } = useMyAccess();
  const [open, setOpen] = useState(false);
  const save = useCatalogSeoSave(() => setOpen(false));

  return (
    <>
      <Button variant="ghost" size="icon" onClick={() => setOpen(true)} aria-label={`Search engine listing for ${category.name}`} title="Search engine listing">
        <Globe className="h-3.5 w-3.5" />
      </Button>
      <SeoMetaModal
        target={
          open
            ? {
                id: category._id,
                kind: "categories",
                name: category.name,
                slug: category.slug,
                slugLocked: !!category.slug_locked,
                fallbackDescription: stripHtml(category.description ?? ""),
                seo: category.seo ?? EMPTY_SEO_META,
              }
            : null
        }
        onOpenChange={setOpen}
        saving={save.isPending}
        canEdit={can(PERMISSIONS.seo.update)}
        onSave={(payload) => save.mutate({ kind: "categories", id: category._id, payload })}
      />
    </>
  );
}
