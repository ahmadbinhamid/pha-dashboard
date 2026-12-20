import { useState } from "react";
import { LayoutDashboard, SlidersHorizontal } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { RefreshControl } from "@/components/shared/RefreshControl";
import { DashboardEditBar } from "@/components/dashboard/DashboardEditBar";
import { DashboardGrid } from "@/components/dashboard/DashboardGrid";
import { WidgetLibrarySheet } from "@/components/dashboard/WidgetLibrarySheet";
import { Button } from "@/components/ui/Button";
import { DateRangePicker } from "@/components/ui/DateRangePicker";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { DASHBOARD_WIDGETS } from "@/config/dashboardWidgets";
import { DEFAULT_RANGE_DAYS } from "@/config/dateRange";
import { useDashboardData } from "@/hooks/useDashboardData";
import { useDashboardLayout } from "@/hooks/useDashboardLayout";
import { useDateRangeParam } from "@/hooks/useDateRangeParam";

export default function DashboardPage() {
  const [range, setRange] = useDateRangeParam(DEFAULT_RANGE_DAYS);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const dashboard = useDashboardLayout();
  const { widgets, hidden } = dashboard.layout;
  // Nothing loads until we know which widgets are on screen.
  const shown = dashboard.isLoading ? [] : widgets.map((w) => w.key);
  const data = useDashboardData(shown, range);
  const hasNone = widgets.length === 0 && hidden.length === 0;

  return (
    <div className="space-y-6">
      <PageHeader title="Home" description="Store performance overview, sales volume & real time inventory telemetry">
        {shown.some((key) => DASHBOARD_WIDGETS[key].ranged) && <DateRangePicker value={range} onChange={setRange} />}
        {!dashboard.isEditing && !dashboard.isLoading && !hasNone && (
          <Button type="button" variant="outline" size="sm" onClick={dashboard.startEditing}>
            <SlidersHorizontal className="h-4 w-4" />
            Customise
          </Button>
        )}
        <RefreshControl queryKeys={[["dashboard"]]} />
      </PageHeader>

      {dashboard.isEditing && (
        <DashboardEditBar
          isSaving={dashboard.isSaving}
          canReset={dashboard.isCustomised}
          onAdd={() => setLibraryOpen(true)}
          onReset={dashboard.reset}
          onCancel={dashboard.cancel}
          onSave={dashboard.save}
        />
      )}

      {dashboard.isLoading ? (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-32 rounded-2xl" />
          ))}
          <Skeleton className="col-span-full h-80 rounded-2xl" />
        </div>
      ) : widgets.length === 0 ? (
        <EmptyState
          icon={LayoutDashboard}
          title="No widgets to show"
          description={
            hasNone ? "Ask your organisation's Admin to add dashboard widgets to your role." : "Add the widgets you want to see here."
          }
          className="py-24"
        />
      ) : (
        <DashboardGrid
          widgets={widgets}
          data={data}
          isEditing={dashboard.isEditing}
          onMove={dashboard.move}
          onResize={dashboard.resize}
          onHide={dashboard.hide}
        />
      )}

      <WidgetLibrarySheet open={libraryOpen} onOpenChange={setLibraryOpen} available={hidden} onAdd={dashboard.add} />
    </div>
  );
}
