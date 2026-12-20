import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { SingleSelect } from "@/components/ui/SingleSelect";
import { CampaignMetricTiles } from "@/components/campaigns/CampaignMetricTiles";
import { ANALYTICS_RANGE_OPTIONS, DEFAULT_ANALYTICS_RANGE } from "@/config/campaigns";
import { useUrlParam } from "@/hooks/useUrlParam";
import { CAMPAIGNS_QUERY_KEY, getCampaignAnalytics } from "@/lib/api/campaigns";
import { DAY_MS } from "@/utils/dateTime";

const ALL_TIME = "all";

const rangeFrom = (range: string) =>
  range === ALL_TIME ? undefined : new Date(Date.now() - Number(range) * DAY_MS).toISOString();

/** Headline performance across every campaign sent in the chosen range. */
export function CampaignAnalyticsSection() {
  const [range, setRange] = useUrlParam<string>("range", DEFAULT_ANALYTICS_RANGE, ANALYTICS_RANGE_OPTIONS);
  const { data, isLoading } = useQuery({
    queryKey: [...CAMPAIGNS_QUERY_KEY, "analytics", range],
    queryFn: () => getCampaignAnalytics({ from: rangeFrom(range) }),
    placeholderData: keepPreviousData,
  });

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-fg">Performance</h2>
        <SingleSelect options={ANALYTICS_RANGE_OPTIONS} value={range} onChange={setRange} className="w-44" />
      </div>
      <CampaignMetricTiles totals={data?.data?.totals} loading={isLoading} />
    </section>
  );
}
