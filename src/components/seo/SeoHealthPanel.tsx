import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import Link from "@/components/ui/Link";
import { SkeletonText } from "@/components/ui/Skeleton";
import { NotFoundHitsPanel } from "@/components/seo/NotFoundHitsPanel";
import { SEO_HEALTH_ISSUES } from "@/config/seo";
import { SEO_QUERY_KEY, getSeoHealth } from "@/lib/api/seo";
import { formatRelativeTime } from "@/utils/format";
import type { SeoHealthIssue, SeoHealthSample } from "@/types/seo";

const TONE_ORDER = { danger: 0, warn: 1, muted: 2 } as const;

function sampleHref(issue: SeoHealthIssue, s: SeoHealthSample) {
  switch (SEO_HEALTH_ISSUES[issue.key].target) {
    case "product":
      return `/products/${s.slug}/edit`;
    case "category":
      return "/seo?tab=categories";
    case "article":
      return `/seo/articles/${s.id}`;
    case "page":
      return `/seo/pages/${s.id}`;
    default:
      return null;
  }
}

/** Store-wide SEO checks with examples to fix, then logged broken links. */
export function SeoHealthPanel() {
  const { data, isLoading, isFetching, refetch } = useQuery({ queryKey: [...SEO_QUERY_KEY, "health"], queryFn: getSeoHealth });
  const health = data?.data;
  const issues = (health?.issues ?? [])
    .filter((i) => i.count > 0)
    .sort((a, b) => TONE_ORDER[SEO_HEALTH_ISSUES[a.key].tone] - TONE_ORDER[SEO_HEALTH_ISSUES[b.key].tone] || b.count - a.count);

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader
          title={issues.length ? `${issues.length} things to improve` : "Search health"}
          description={health ? `${health.products} products on your website · checked ${formatRelativeTime(health.checked_at)}` : undefined}
          right={
            <Button variant="secondary" size="sm" onClick={() => void refetch()} disabled={isFetching}>
              <RefreshCw className="h-3.5 w-3.5" />
              Check again
            </Button>
          }
        />
        {isLoading ? (
          <div className="p-5">
            <SkeletonText lines={6} />
          </div>
        ) : issues.length === 0 ? (
          <div className="flex items-center gap-3 px-5 py-6 text-sm text-fg/70">
            <CheckCircle2 className="h-5 w-5 text-ok" />
            No issues found. Keep adding descriptions and blog posts to grow traffic.
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {issues.map((issue) => {
              const meta = SEO_HEALTH_ISSUES[issue.key];
              return (
                <li key={issue.key} className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-start sm:gap-4">
                  <Badge variant={meta.tone} className="w-fit shrink-0 tabular-nums">
                    {issue.count}
                  </Badge>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-fg">{meta.title}</p>
                    <p className="mt-0.5 text-xs text-fg/65">{meta.why}</p>
                    {issue.samples.length ? (
                      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs">
                        {issue.samples.map((s) => {
                          const href = sampleHref(issue, s);
                          return href ? (
                            <Link key={s.id} href={href} className="max-w-64 truncate text-accent hover:underline">
                              {s.name}
                            </Link>
                          ) : null;
                        })}
                        {issue.count > issue.samples.length ? <span className="text-fg/50">+{issue.count - issue.samples.length} more</span> : null}
                      </div>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
      <NotFoundHitsPanel />
    </div>
  );
}
