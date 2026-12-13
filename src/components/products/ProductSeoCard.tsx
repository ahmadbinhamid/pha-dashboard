import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader } from "@/components/ui/Card";
import { SearchResultPreview } from "@/components/seo/SearchResultPreview";
import { SeoMetaModal } from "@/components/seo/SeoMetaModal";
import { CATALOG_SEO_PATH, EMPTY_SEO_META } from "@/config/seo";
import { PERMISSIONS } from "@/config/permissions";
import { useCatalogSeoSave } from "@/hooks/useCatalogSeoSave";
import { useMyAccess } from "@/hooks/useMyAccess";
import { useSeoSettings } from "@/hooks/useSeoSettings";
import { productSeoPreview } from "@/lib/seo/productSeoPreview";
import { stripHtml } from "@/lib/seo/seoText";
import type { Product } from "@/types/product";

interface ProductSeoCardProps {
  product: Product;
}

/** How the product shows in Google; render inside a seo.view gate. */
export function ProductSeoCard({ product }: ProductSeoCardProps) {
  const navigate = useNavigate();
  const { can } = useMyAccess();
  const { settings } = useSeoSettings();
  const [open, setOpen] = useState(false);
  const save = useCatalogSeoSave((slug) => {
    setOpen(false);
    // The edit page lives at the product's slug, so follow a URL change.
    if (slug !== product.slug) navigate(`/products/${slug}/edit`, { replace: true });
  });

  const preview = productSeoPreview(product, settings);
  const path = `${CATALOG_SEO_PATH.products}/${product.slug}`;

  return (
    <Card>
      <CardHeader
        title="Search engine listing"
        right={
          <Button type="button" variant="link" size="inline" onClick={() => setOpen(true)}>
            {can(PERMISSIONS.seo.update) ? "Edit" : "View"}
          </Button>
        }
      />
      <CardContent>
        <SearchResultPreview
          url={`${settings?.storefront_url ?? ""}${path}`}
          title={preview.title}
          description={preview.description}
          noindex={product.seo?.noindex}
        />
      </CardContent>
      <SeoMetaModal
        target={
          open
            ? {
                id: product._id,
                kind: "products",
                name: product.title,
                slug: product.slug,
                slugLocked: !!product.slug_locked,
                fallbackDescription: stripHtml(product.description ?? "") || preview.description,
                seo: product.seo ?? EMPTY_SEO_META,
              }
            : null
        }
        onOpenChange={setOpen}
        saving={save.isPending}
        canEdit={can(PERMISSIONS.seo.update)}
        onSave={(payload) => save.mutate({ kind: "products", id: product._id, payload })}
      />
    </Card>
  );
}
