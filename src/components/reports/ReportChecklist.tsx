import { Checkbox } from "@/components/ui/Checkbox";
import { REPORT_GROUPS, REPORT_KEYS } from "@/config/reports";
import type { ReportKey } from "@/types/reports";

interface ReportChecklistProps {
  value: ReportKey[];
  onChange: (reports: ReportKey[]) => void;
}

/** Tick the reports to include; they always come out in this order. */
export function ReportChecklist({ value, onChange }: ReportChecklistProps) {
  const toggle = (key: ReportKey) =>
    onChange(REPORT_KEYS.filter((k) => (k === key ? !value.includes(k) : value.includes(k))));

  return (
    <div className="space-y-4 rounded-xl border border-border p-4">
      {REPORT_GROUPS.map((group) => (
        <div key={group.label} role="group" aria-label={group.label}>
          <p className="pb-2 text-xs font-semibold text-fg/50">{group.label}</p>
          <div className="grid gap-x-4 gap-y-2.5 sm:grid-cols-2">
            {group.reports.map(({ value: key, label, hint }) => (
              <Checkbox key={key} label={label} description={hint} checked={value.includes(key)} onChange={() => toggle(key)} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
