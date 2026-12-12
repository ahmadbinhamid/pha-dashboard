import { Card, CardHeader } from "@/components/ui/Card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/Table";
import { CampaignRunStatusBadge } from "@/components/campaigns/CampaignRunStatusBadge";
import { DELIVERY_TRANSPORT_LABEL } from "@/config/campaigns";
import { formatDateTime } from "@/lib/campaigns/campaignForm";
import { isTrackedRun } from "@/lib/campaigns/campaignStats";
import type { CampaignCounters, CampaignRun } from "@/types/campaign";

// Mailjet-only counters; SMTP sends never learn these, so they show a dash.
const TRACKED_COLUMNS: { key: keyof CampaignCounters; label: string }[] = [
  { key: "delivered", label: "Delivered" },
  { key: "opened", label: "Opened" },
  { key: "clicked", label: "Clicked" },
  { key: "bounced", label: "Bounced" },
  { key: "unsubscribed", label: "Unsubs" },
];

const NUMBER_CELL = "text-right text-fg/70";

export function CampaignRunsTable({ runs }: { runs: CampaignRun[] }) {
  if (!runs.length) return null;
  return (
    <Card>
      <CardHeader title="Send history" description="Each send freezes the content as it was at that moment." />
      <div className="overflow-x-auto">
        <Table className="min-w-220">
          <TableHeader>
            <TableRow>
              <TableHead>Started</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Via</TableHead>
              <TableHead className="text-right">Recipients</TableHead>
              <TableHead className="text-right">Sent</TableHead>
              {TRACKED_COLUMNS.map((c) => (
                <TableHead key={c.key} className="text-right">
                  {c.label}
                </TableHead>
              ))}
              <TableHead className="text-right">Failed</TableHead>
              <TableHead className="text-right">Skipped</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {runs.map((run) => (
              <TableRow key={run._id}>
                <TableCell className="text-fg/70">{formatDateTime(run.started_at)}</TableCell>
                <TableCell>
                  <CampaignRunStatusBadge status={run.status} />
                  {run.error ? <div className="mt-1 text-xs text-danger">{run.error}</div> : null}
                </TableCell>
                <TableCell className="text-fg/70">{DELIVERY_TRANSPORT_LABEL[run.transport ?? "smtp"]}</TableCell>
                <TableCell className={NUMBER_CELL}>{run.total || "—"}</TableCell>
                <TableCell className={NUMBER_CELL}>{run.sent}</TableCell>
                {TRACKED_COLUMNS.map((c) => (
                  <TableCell key={c.key} className={NUMBER_CELL}>
                    {isTrackedRun(run) ? run[c.key] : "—"}
                  </TableCell>
                ))}
                <TableCell className={run.failed ? "text-right text-danger" : NUMBER_CELL}>{run.failed}</TableCell>
                <TableCell className={NUMBER_CELL}>{run.skipped}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </Card>
  );
}
