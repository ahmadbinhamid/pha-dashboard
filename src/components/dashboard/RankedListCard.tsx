import type { ComponentType } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { DashboardSectionLabel } from "@/components/dashboard/DashboardSectionLabel";
import { formatCurrencyFromCents } from "@/utils/format";
import type { RankedList } from "@/types/dashboard";

interface RankedListCardProps {
  title: string;
  description: string;
  icon: ComponentType<{ className?: string }>;
  emptyText: string;
  list?: RankedList;
  loading?: boolean;
  // The full report; left out for roles without Reports.
  href?: string;
}

/** Top rows of a report with their share of the total as a bar. */
export function RankedListCard({ title, description, icon, emptyText, list, loading, href }: RankedListCardProps) {
  const navigate = useNavigate();
  const items = list?.items ?? [];

  return (
    <Card className="flex h-full min-w-0 flex-col p-4 shadow-card transition-shadow duration-300 hover:shadow-md sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <DashboardSectionLabel description={description}>{title}</DashboardSectionLabel>
        {href ? (
          <Button type="button" variant="link" size="inline" className="shrink-0" onClick={() => navigate(href)}>
            View report
            <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        ) : null}
      </div>

      <CardContent className="flex-1 px-0 pt-4 pb-0 sm:px-0">
        {loading || !list ? (
          <div className="space-y-4">
            {Array.from({ length: 5 }, (_, i) => (
              <Skeleton key={i} className="h-8" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <EmptyState icon={icon} title="Nothing yet" description={emptyText} className="py-8" />
        ) : (
          <ol className="space-y-3.5">
            {items.map((item, i) => (
              <li key={`${item.label}-${i}`} className="text-xs">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="truncate font-semibold text-fg">{item.label}</span>
                  <span className="shrink-0 font-bold text-fg tabular-nums">{formatCurrencyFromCents(item.amount_cents)}</span>
                </div>
                <div className="mt-0.5 flex items-baseline justify-between gap-3 text-2xs text-fg/50">
                  <span className="truncate">{item.caption}</span>
                  <span className="shrink-0 tabular-nums">{item.share_pct.toFixed(1)}%</span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-accent" style={{ width: `${Math.max(0, Math.min(item.share_pct, 100))}%` }} />
                </div>
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}
