import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { FileSpreadsheet, FileText, FileX2 } from "lucide-react";
import { ReportTable } from "@/components/reports/ReportTable";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { SingleSelect } from "@/components/ui/SingleSelect";
import { Skeleton } from "@/components/ui/Skeleton";
import { PERMISSIONS } from "@/config/permissions";
import { PAGE_REFETCH_MS } from "@/config/refresh";
import { REPORT_GROUPS, REPORT_OPTIONS } from "@/config/reports";
import { useToast } from "@/context";
import { useMyAccess } from "@/hooks/useMyAccess";
import { useUrlParam } from "@/hooks/useUrlParam";
import { exportReports, getReportDetail } from "@/lib/api/reports";
import { cn } from "@/utils/cn";
import { formatDateRangeLabel, type DateRangeValue } from "@/utils/dateRange";
import { saveBlob } from "@/utils/download";
import type { ReportFormat, ReportKey } from "@/types/reports";

/** Pick a report on the left, read every line of it on the right. */
export function ReportExplorer({ range }: { range: DateRangeValue }) {
  const { toast } = useToast();
  const canExport = useMyAccess().can(PERMISSIONS.reports.export);
  const [report, setReport] = useUrlParam<ReportKey>("report", "sales_by_day", REPORT_OPTIONS);
  const [exporting, setExporting] = useState<ReportFormat | null>(null);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["reports", "detail", report, range],
    queryFn: () => getReportDetail(report, range),
    refetchInterval: PAGE_REFETCH_MS,
  });
  const detail = data?.data;

  const download = useMutation({
    mutationFn: (format: ReportFormat) => exportReports({ ...range, reports: [report], format }),
    onMutate: setExporting,
    onSuccess: ({ blob, filename }) => saveBlob(blob, filename),
    onError: (err: Error) => {
      toast({ title: "Couldn't create the file", description: err.message, tone: "danger" });
    },
    onSettled: () => setExporting(null),
  });

  return (
    <div className="grid gap-4 lg:grid-cols-[15rem_minmax(0,1fr)]">
      <SingleSelect className="lg:hidden" aria-label="Report" options={REPORT_OPTIONS} value={report} onChange={(v) => setReport(v as ReportKey)} />
      <nav aria-label="Reports" className="space-y-4 max-lg:hidden">
        {REPORT_GROUPS.map((group) => (
          <div key={group.label}>
            <p className="px-3 pb-1 text-2xs font-semibold text-fg/45">{group.label}</p>
            {group.reports.map(({ value, label }) => (
              <Button
                key={value}
                type="button"
                variant="ghost"
                size="sm"
                aria-current={value === report ? "page" : undefined}
                className={cn("w-full justify-start px-3 font-medium text-fg/70", value === report && "bg-accent/10 font-semibold text-accent")}
                onClick={() => setReport(value)}
              >
                {label}
              </Button>
            ))}
          </div>
        ))}
      </nav>

      <Card className="min-w-0 self-start overflow-hidden shadow-card">
        {isLoading ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 8 }, (_, i) => (
              <Skeleton key={i} className="h-8" />
            ))}
          </div>
        ) : isError || !detail ? (
          <EmptyState
            icon={FileX2}
            title="Couldn't load this report"
            description={error?.message ?? "Please try again."}
            action={
              <Button type="button" variant="outline" size="sm" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          />
        ) : (
          <>
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border p-4 sm:px-5">
              <div className="min-w-0">
                <h2 className="flex flex-wrap items-center gap-2 text-base font-semibold text-fg">
                  {detail.title}
                  <Badge>{detail.current ? "As of now" : formatDateRangeLabel(detail.range)}</Badge>
                </h2>
                <p className="mt-0.5 text-xs text-fg/55">{detail.description}</p>
              </div>
              {canExport ? (
                <div className="flex gap-2">
                  <Button type="button" variant="outline" size="sm" disabled={exporting !== null} onClick={() => download.mutate("pdf")}>
                    <FileText className="h-4 w-4" />
                    {exporting === "pdf" ? "Creating…" : "PDF"}
                  </Button>
                  <Button type="button" variant="outline" size="sm" disabled={exporting !== null} onClick={() => download.mutate("xlsx")}>
                    <FileSpreadsheet className="h-4 w-4" />
                    {exporting === "xlsx" ? "Creating…" : "Excel"}
                  </Button>
                </div>
              ) : null}
            </div>
            {detail.rows.length === 0 ? (
              <EmptyState icon={FileText} title="Nothing to report" description={detail.current ? "There is nothing here right now." : "There is nothing in this period."} />
            ) : (
              <>
                <ReportTable report={detail} />
                <p className="border-t border-border px-5 py-2.5 text-2xs text-fg/50">
                  {detail.total_rows > detail.rows.length
                    ? `Showing the first ${detail.rows.length} of ${detail.total_rows.toLocaleString("en-AU")} rows. Totals cover all of them${canExport ? "; download Excel for the full list" : ""}.`
                    : `${detail.total_rows} ${detail.total_rows === 1 ? "row" : "rows"}`}
                </p>
              </>
            )}
          </>
        )}
      </Card>
    </div>
  );
}
