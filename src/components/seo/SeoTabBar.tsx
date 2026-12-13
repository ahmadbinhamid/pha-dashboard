import { useQuery } from "@tanstack/react-query";
import { PageTabBar, type PageTabItem } from "@/components/shared/PageTabBar";
import { SEO_TABS, SEO_TAB_LABEL } from "@/config/seo";
import { SEO_QUERY_KEY, getSeoOverview } from "@/lib/api/seo";
import type { SeoOverview, SeoTab } from "@/types/seo";

interface SeoTabBarProps {
  active: SeoTab;
  onSelect: (tab: SeoTab) => void;
}

// Catalogue tabs count only what needs fixing, so a zero means all done.
function missingDescription(missing: number, plural: string): Partial<PageTabItem<SeoTab>> {
  if (!missing) return { status: "ok", hint: `All ${plural} have text of their own` };
  return { count: missing, status: "warn", hint: `${missing} ${plural} rely on automatic text only` };
}

function details(tab: SeoTab, o: SeoOverview): Partial<PageTabItem<SeoTab>> {
  switch (tab) {
    case "articles": {
      const { draft, scheduled, published } = o.articles;
      return { count: draft + scheduled + published, hint: `${published} published, ${draft} drafts` };
    }
    case "pages":
      return { count: o.pages.published + o.pages.draft, hint: `${o.pages.draft} drafts` };
    case "products":
      return missingDescription(o.products_missing_description, "products");
    case "categories":
      return missingDescription(o.categories_missing_description, "categories");
    case "redirects":
      return { count: o.redirects };
    case "health":
    case "settings":
      return {};
  }
}

/** SEO sections, with counts and a warning on what needs attention. */
export function SeoTabBar({ active, onSelect }: SeoTabBarProps) {
  const { data } = useQuery({ queryKey: [...SEO_QUERY_KEY, "overview"], queryFn: getSeoOverview });
  const overview = data?.data;
  const tabs = SEO_TABS.map((id) => ({ id, label: SEO_TAB_LABEL[id], ...(overview ? details(id, overview) : {}) }));

  return <PageTabBar tabs={tabs} activeId={active} onSelect={onSelect} ariaLabel="SEO sections" />;
}
