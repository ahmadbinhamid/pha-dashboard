import { useState } from "react";
import { Download } from "lucide-react";
import { Can } from "@/components/auth/Can";
import { ReportExplorer } from "@/components/reports/ReportExplorer";
import { ReportExportModal } from "@/components/reports/ReportExportModal";
import { ReportSchedulesPanel } from "@/components/reports/ReportSchedulesPanel";
import { ReportsOverview } from "@/components/reports/ReportsOverview";
import { PageHeader } from "@/components/shared/PageHeader";
import { RefreshControl } from "@/components/shared/RefreshControl";
import { Button } from "@/components/ui/Button";
import { DateRangePicker } from "@/components/ui/DateRangePicker";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/Tabs";
import { DEFAULT_RANGE_DAYS } from "@/config/dateRange";
import { PERMISSIONS } from "@/config/permissions";
import { REPORTS_TABS, type ReportsTab } from "@/config/reports";
import { useDateRangeParam } from "@/hooks/useDateRangeParam";
import { useMyAccess } from "@/hooks/useMyAccess";
import { useUrlParam } from "@/hooks/useUrlParam";
import { REPORT_SCHEDULES_QUERY_KEY } from "@/lib/api/reports";

export default function ReportsPage() {
  const canSchedule = useMyAccess().can(PERMISSIONS.reports.schedule);
  const [range, setRange] = useDateRangeParam(DEFAULT_RANGE_DAYS);
  const tabs = REPORTS_TABS.filter((t) => t.value !== "scheduled" || canSchedule);
  const [tab, setTab] = useUrlParam<ReportsTab>("tab", "overview", tabs);
  const [exportOpen, setExportOpen] = useState(false);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports & Analytics"
        description={<span className="hidden sm:inline">Sales, money and stock in detail: on screen, as a file or by email.</span>}
      >
        {tab !== "scheduled" && <DateRangePicker value={range} onChange={setRange} />}
        {tab !== "scheduled" && (
          <Can permission={PERMISSIONS.reports.export}>
            <Button type="button" variant="primary" size="sm" onClick={() => setExportOpen(true)}>
              <Download className="h-4 w-4" />
              Export
            </Button>
          </Can>
        )}
        {/* /reports queries plus the dashboard stats in Inventory Insights. */}
        <RefreshControl queryKeys={[["reports"], ["dashboard", "stats"], REPORT_SCHEDULES_QUERY_KEY]} />
      </PageHeader>

      <Tabs value={tab} onValueChange={(next) => setTab(next as ReportsTab)}>
        <TabsList className="gap-5">
          {tabs.map(({ value, label }) => (
            <TabsTrigger key={value} value={value}>
              {label}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="overview">
          <ReportsOverview range={range} />
        </TabsContent>
        <TabsContent value="detail">
          <ReportExplorer range={range} />
        </TabsContent>
        {canSchedule && (
          <TabsContent value="scheduled">
            <ReportSchedulesPanel />
          </TabsContent>
        )}
      </Tabs>

      <ReportExportModal open={exportOpen} onOpenChange={setExportOpen} range={range} />
    </div>
  );
}
