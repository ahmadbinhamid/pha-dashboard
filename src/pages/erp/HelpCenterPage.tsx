import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { SearchX } from "lucide-react";
import { HelpArticleCard } from "@/components/help/HelpArticleCard";
import { HelpSearchField } from "@/components/help/HelpSearchField";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { HELP_ARTICLES, HELP_CATEGORIES } from "@/config/help";
import { useMyAccess } from "@/hooks/useMyAccess";
import { searchHelpArticles, visibleHelpArticles } from "@/utils/help";

export default function HelpCenterPage() {
  const { can } = useMyAccess();
  // In the URL so a search survives opening an article and coming back.
  const [params, setParams] = useSearchParams();
  const query = params.get("q") ?? "";

  const articles = useMemo(() => visibleHelpArticles(HELP_ARTICLES, can), [can]);
  const results = useMemo(() => searchHelpArticles(articles, query), [articles, query]);

  function setQuery(next: string) {
    setParams(next ? { q: next } : {}, { replace: true });
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader title="Help Centre" description="Step-by-step guides for every part of Parts Manager." />
      <HelpSearchField value={query} onChange={setQuery} />

      {query ? (
        <section className="space-y-2">
          <p className="text-xs text-fg/55">
            {results.length} {results.length === 1 ? "article" : "articles"} found
          </p>
          {results.length ? (
            results.map((a) => <HelpArticleCard key={a.slug} article={a} />)
          ) : (
            <EmptyState icon={SearchX} title="No articles match" description="Try a different word, e.g. product, invoice or eBay." />
          )}
        </section>
      ) : (
        HELP_CATEGORIES.map((category) => {
          const inCategory = articles.filter((a) => a.category === category.key);
          if (!inCategory.length) return null;
          return (
            <section key={category.key} className="space-y-2">
              <div>
                <h2 className="text-sm font-semibold text-fg">{category.label}</h2>
                <p className="text-xs text-fg/55">{category.description}</p>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {inCategory.map((a) => (
                  <HelpArticleCard key={a.slug} article={a} />
                ))}
              </div>
            </section>
          );
        })
      )}
    </div>
  );
}
