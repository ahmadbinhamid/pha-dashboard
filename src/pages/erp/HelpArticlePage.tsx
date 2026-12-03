import { useMemo } from "react";
import { Navigate, useParams } from "react-router-dom";
import { HelpArticleCard } from "@/components/help/HelpArticleCard";
import { HelpStepList } from "@/components/help/HelpStepList";
import { PageHeader } from "@/components/shared/PageHeader";
import { BreadcrumbNav } from "@/components/ui/BreadcrumbNav";
import { Card } from "@/components/ui/Card";
import { HELP_ARTICLES, HELP_CATEGORIES } from "@/config/help";
import { useMyAccess } from "@/hooks/useMyAccess";
import { visibleHelpArticles } from "@/utils/help";

export default function HelpArticlePage() {
  const { slug } = useParams();
  const { can, isLoading } = useMyAccess();
  const articles = useMemo(() => visibleHelpArticles(HELP_ARTICLES, can), [can]);
  const article = articles.find((a) => a.slug === slug);

  // Wait for permissions, else a gated article flashes "not found".
  if (isLoading) return null;
  if (!article) return <Navigate to="/help" replace />;

  const category = HELP_CATEGORIES.find((c) => c.key === article.category);
  const related = (article.related ?? [])
    .map((s) => articles.find((a) => a.slug === s))
    .filter((a): a is NonNullable<typeof a> => !!a);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <BreadcrumbNav items={[{ label: "Help Centre", href: "/help" }, { label: category?.label ?? "Article" }]} />
      <PageHeader title={article.title} description={article.summary} />
      <Card className="p-5 sm:p-8">
        <HelpStepList steps={article.steps} />
      </Card>
      {related.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-sm font-semibold text-fg">Related articles</h2>
          <div className="grid gap-2 sm:grid-cols-2">
            {related.map((a) => (
              <HelpArticleCard key={a.slug} article={a} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
