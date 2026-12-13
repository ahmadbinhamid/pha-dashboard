import { fillTemplate, stripHtml, vehicleLabel } from "@/lib/seo/seoText";
import type { Product } from "@/types/product";
import type { SeoSettings } from "@/types/seo";

/** The title and description the storefront renders for a product. */
export function productSeoPreview(product: Product, settings: SeoSettings | null | undefined) {
  const own = settings?.meta_templates.product;
  const fallback = settings?.suggestions.meta_templates.product;
  const fill = (pattern?: string) =>
    pattern
      ? fillTemplate(pattern, {
          site: settings?.site_name,
          title: product.title,
          brand: product.brand,
          part_number: product.mpn,
          category: product.categories?.[0]?.name,
          vehicle: vehicleLabel(product.vehicle),
        })
      : "";
  const seo = product.seo;
  return {
    title: seo?.meta_title || fill(own?.meta_title || fallback?.meta_title) || product.title,
    description:
      seo?.meta_description ||
      fill(own?.meta_description) ||
      stripHtml(product.description ?? "") ||
      fill(fallback?.meta_description),
  };
}
