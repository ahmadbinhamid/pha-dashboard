import { CalendarClock, Mail, MoreHorizontal, Pencil, Send, Trash2 } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/ActionsMenu";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Switch } from "@/components/ui/Switch";
import { DIGEST_WEEKDAY_OPTIONS } from "@/config/inventoryDigest";
import { REPORT_FORMAT_OPTIONS, REPORT_LABEL } from "@/config/reports";
import { formatOrdinal } from "@/utils/format";
import { SYDNEY_TZ } from "@/utils/timezone";
import type { ReportSchedule } from "@/types/reports";

interface ReportScheduleCardProps {
  schedule: ReportSchedule;
  isSending: boolean;
  isToggling: boolean;
  onToggle: (isActive: boolean) => void;
  onSendNow: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

const formatSydney = (iso: string) =>
  new Date(iso).toLocaleString("en-AU", { timeZone: SYDNEY_TZ, weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

const formatTime = (time: string) =>
  new Date(`2000-01-01T${time}:00`).toLocaleTimeString("en-AU", { hour: "numeric", minute: "2-digit" });

function describeTiming({ frequency, weekday, month_day, send_time }: ReportSchedule) {
  const time = formatTime(send_time);
  if (frequency === "daily") return `Every day at ${time}`;
  if (frequency === "monthly") return `${formatOrdinal(month_day)} of each month at ${time}`;
  return `Every ${DIGEST_WEEKDAY_OPTIONS.find((d) => d.value === String(weekday))?.label} at ${time}`;
}

export function ReportScheduleCard({ schedule, isSending, isToggling, onToggle, onSendNow, onEdit, onDelete }: ReportScheduleCardProps) {
  const { name, reports, formats, recipients, is_active, next_run_at, last_run_at, last_status, last_error } = schedule;
  const fileTypes = REPORT_FORMAT_OPTIONS.filter((f) => formats.includes(f.value)).map((f) => f.label);

  return (
    <Card className="flex flex-col gap-3 p-4 shadow-card sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold text-fg">{name}</h3>
          <p className="mt-0.5 text-xs text-fg/55">{describeTiming(schedule)}</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Switch bare label={is_active ? `Pause ${name}` : `Resume ${name}`} checked={is_active} loading={isToggling} onCheckedChange={onToggle} />
          <DropdownMenu>
            <DropdownMenuTrigger aria-label={`Actions for ${name}`}>
              <MoreHorizontal className="h-4 w-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={onEdit}>
                <Pencil className="h-4 w-4" />
                Edit
              </DropdownMenuItem>
              <DropdownMenuItem destructive onSelect={onDelete}>
                <Trash2 className="h-4 w-4" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {reports.map((key) => (
          <Badge key={key}>{REPORT_LABEL[key]}</Badge>
        ))}
      </div>

      <p className="flex items-center gap-2 text-xs text-fg/65">
        <Mail className="h-3.5 w-3.5 shrink-0 text-fg/40" />
        <span className="truncate" title={recipients.join(", ")}>
          {recipients.join(", ")}
        </span>
        <span className="shrink-0 text-fg/45">· {fileTypes.join(" and ")}</span>
      </p>

      <div className="mt-auto flex items-center justify-between gap-3 border-t border-border pt-3">
        <div className="min-w-0 text-2xs text-fg/55">
          <p className="flex items-center gap-1.5 font-medium text-fg/70">
            <CalendarClock className="h-3.5 w-3.5 shrink-0" />
            {is_active && next_run_at ? `Next: ${formatSydney(next_run_at)} (Sydney)` : "Paused"}
          </p>
          {last_status === "failed" ? (
            <p className="mt-0.5 truncate text-danger" title={last_error ?? undefined}>
              Last send failed: {last_error ?? "unknown reason"}
            </p>
          ) : last_run_at ? (
            <p className="mt-0.5">Last sent {formatSydney(last_run_at)}</p>
          ) : null}
        </div>
        <Button type="button" variant="outline" size="sm" className="shrink-0" disabled={isSending} onClick={onSendNow}>
          <Send className="h-3.5 w-3.5" />
          {isSending ? "Sending…" : "Send now"}
        </Button>
      </div>
    </Card>
  );
}
