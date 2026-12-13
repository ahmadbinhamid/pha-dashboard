import { Badge } from "@/components/ui/Badge";
import { META_LIMITS } from "@/config/seo";
import type { SeoMeta } from "@/types/seo";

interface SeoStatusBadgeProps {
  seo: SeoMeta;
  // The item's own description text, which search falls back to.
  ownText: string;
}

/** Whether a product or category is ready for search, at a glance. */
export function SeoStatusBadge({ seo, ownText }: SeoStatusBadgeProps) {
  if (seo.noindex) return <Badge variant="muted">Hidden from Google</Badge>;
  if (seo.meta_description.length > META_LIMITS.description) return <Badge variant="warn">Description too long</Badge>;
  if (seo.meta_description) return <Badge variant="ok">Custom</Badge>;
  if (ownText) return <Badge variant="ok">Uses its description</Badge>;
  return <Badge variant="warn">Automatic text only</Badge>;
}
