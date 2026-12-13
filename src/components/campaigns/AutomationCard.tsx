import { Clock, Pencil } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import Link from "@/components/ui/Link";
import { StatIcon } from "@/components/ui/StatIcon";
import { Switch } from "@/components/ui/Switch";
import { AUTOMATIONS_BASE_PATH, AUTOMATION_KINDS } from "@/config/automations";
import { cn } from "@/utils/cn";
import { pluralize } from "@/utils/format";
import type { Automation } from "@/types/automation";

interface AutomationCardProps {
  automation: Automation;
  canToggle: boolean;
  toggling: boolean;
  onToggle: (enabled: boolean) => void;
  onEdit: () => void;
}

function timing(a: Automation) {
  if (a.kind === "win_back") return `${pluralize(a.delay, "day")} after a customer's last order`;
  if (a.delay === 0) return "Straight after they sign up";
  return `${pluralize(a.delay, "hour")} after ${a.kind === "welcome" ? "they sign up" : "they leave checkout"}`;
}

export function AutomationCard({ automation: a, canToggle, toggling, onToggle, onEdit }: AutomationCardProps) {
  const meta = AUTOMATION_KINDS[a.kind];
  const stats = [
    { label: "Sent", value: a.sends.sent },
    { label: "Sending", value: a.sends.queued },
    { label: "Failed", value: a.sends.failed, tone: a.sends.failed ? "text-danger" : undefined },
    { label: "Skipped", value: a.sends.skipped },
  ];

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start">
        <StatIcon icon={meta.icon} className="h-10 w-10" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Link href={`${AUTOMATIONS_BASE_PATH}/${a.kind}`} className="font-medium text-fg hover:text-accent">
              {meta.label}
            </Link>
            {a.configured ? (
              <Badge variant={a.enabled ? "ok" : "muted"}>{a.enabled ? "On" : "Off"}</Badge>
            ) : (
              <Badge variant="warn">Not set up</Badge>
            )}
          </div>
          <p className="mt-1 text-sm text-fg/60">{meta.description}</p>
          <p className="mt-2 flex items-center gap-1.5 text-xs text-fg/55">
            <Clock className="h-3.5 w-3.5 shrink-0" />
            {timing(a)}
          </p>
        </div>
        <dl className="grid grid-cols-4 gap-3 sm:w-72 sm:shrink-0">
          {stats.map((s) => (
            <div key={s.label} className="min-w-0">
              <dt className="truncate text-2xs uppercase tracking-wide text-fg/45">{s.label}</dt>
              <dd className={cn("mt-0.5 text-base font-semibold tabular-nums text-fg", s.tone)}>{s.value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-border bg-bg-2/40 px-5 py-3">
        <Switch
          checked={a.enabled}
          onCheckedChange={onToggle}
          disabled={!canToggle || toggling || !a.configured}
          label={a.enabled ? "Sending automatically" : "Switched off"}
        />
        <Button variant="secondary" size="sm" onClick={onEdit}>
          <Pencil className="h-3.5 w-3.5" />
          {a.configured ? "Edit" : "Set up"}
        </Button>
      </div>
    </Card>
  );
}
