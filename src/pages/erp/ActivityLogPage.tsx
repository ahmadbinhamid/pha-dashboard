import { useQuery } from "@tanstack/react-query";
import { Activity, ShoppingCart, Boxes, History } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { FilterGroup } from "@/components/shared/FilterGroup";
import { Pagination } from "@/components/ui/Pagination";
import { SingleSelect } from "@/components/ui/SingleSelect";
import { Input } from "@/components/ui/Input";
import { DateRangePicker } from "@/components/ui/DateRangePicker";
import { PageHeader } from "@/components/shared/PageHeader";
import { MetricCard } from "@/components/dashboard/MetricCard";
import { ActivityLogTable } from "@/components/activity/ActivityLogTable";
import { listActivityLog, getActivityAnalytics } from "@/lib/api/dashboard";
import { useListQuery } from "@/hooks/useListQuery";
import { toDateRange } from "@/utils/dateRange";
import type { ActivityEventType } from "@/types/dashboard";
import { MetricGrid } from "@/components/dashboard/MetricGrid";
import { ListSkeleton } from "@/components/ui/ListSkeleton";
import { EmptyState } from "@/components/ui/EmptyState";

const TYPE_FILTERS: { label: string; value: ActivityEventType | "" }[] = [
  { label: "All Activity", value: "" },
  { label: "Orders", value: "order" },
  { label: "Stock Changes", value: "stock" },
];

const DEFAULT_FILTERS: { type: ActivityEventType | ""; from: string; to: string } = { type: "", from: "", to: "" };
const LIST_CONFIG = { options: { type: TYPE_FILTERS } };

export default function ActivityLogPage() {
  const { input, setInput, search, filters, setFilters, clearFilters, page, setPage, limit, setLimit } = useListQuery(
    DEFAULT_FILTERS,
    LIST_CONFIG,
  );
  const { type } = filters;
  const range = toDateRange(filters.from, filters.to);

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ["dashboard", "activity-log", { type, ...range, search, page, limit }],
    queryFn: () =>
      listActivityLog({
        type: type || undefined,
        ...range,
        search: search || undefined,
        page,
        limit,
      }),
  });

  const { data: analyticsRes, isLoading: analyticsLoading } = useQuery({
    queryKey: ["dashboard", "activity-log", "analytics", range],
    queryFn: () => getActivityAnalytics(range),
  });

  const events = data?.data?.items ?? [];
  const total = data?.data?.total ?? 0;
  const totalPages = data?.data?.totalPages ?? 1;
  const analytics = analyticsRes?.data;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Activity Log"
        description="Every order and inventory change across your store, newest first"
      />

      <MetricGrid columns={3} phoneColumns={3}>
        <MetricCard
          label="Total Events"
          value={analytics?.totalEvents ?? 0}
          subLabel={range.from ? "In selected range" : "Last 14 days"}
          icon={<Activity className="h-3.5 w-3.5" />}
          size="sm"
          loading={analyticsLoading}
        />
        <MetricCard
          label="Orders"
          value={analytics?.orderEvents ?? 0}
          icon={<ShoppingCart className="h-3.5 w-3.5" />}
          size="sm"
          loading={analyticsLoading}
        />
        <MetricCard
          label="Stock Changes"
          value={analytics?.stockEvents ?? 0}
          icon={<Boxes className="h-3.5 w-3.5" />}
          size="sm"
          loading={analyticsLoading}
        />
      </MetricGrid>

      <Card>
        <div className="flex items-center gap-2 border-b border-border px-4 py-4 sm:justify-between sm:px-5">
          <Input
            type="search"
            placeholder="Search order #, customer, product…"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="h-9 min-w-0 flex-1 sm:max-w-96"
          />
          <div className="flex items-center gap-3">
            {isFetching && !isLoading && <span className="text-xs text-fg/40 max-sm:hidden">Updating…</span>}
            <FilterGroup
              activeCount={(type ? 1 : 0) + (range.from ? 1 : 0)}
              onClear={clearFilters}
              filters={[
                {
                  id: "type",
                  label: "Activity",
                  control: <SingleSelect size="sm" options={TYPE_FILTERS} value={type} onChange={(v) => setFilters({ type: v as ActivityEventType | "" })} />,
                },
                {
                  id: "dates",
                  label: "Dates",
                  control: (
                    <DateRangePicker
                      value={range}
                      onChange={({ from = "", to = "" }) => setFilters({ from, to })}
                      placeholder="Last 14 days"
                      allowClear
                    />
                  ),
                },
              ]}
            />
          </div>
        </div>

        {isLoading ? (
          <ListSkeleton />
        ) : events.length === 0 ? (
          <EmptyState icon={History} title="No activity found" description="Try widening your filters or date range." className="py-20" />
        ) : (
          <ActivityLogTable events={events} />
        )}

        <Pagination
          currentPage={page}
          totalPages={totalPages}
          totalItems={total}
          itemsPerPage={limit}
          onLimitChange={setLimit}
          isLoading={isFetching}
          onPageChange={setPage}
        />
      </Card>
    </div>
  );
}

