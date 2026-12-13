import { useId } from "react";
import { Label } from "@/components/ui/Label";
import { Input } from "@/components/ui/Input";
import { Switch } from "@/components/ui/Switch";
import { CHAT_WEEKDAYS } from "@/config/chat";
import { cn } from "@/utils/cn";
import type { ChatHours } from "@/types/chat";

interface ChatHoursEditorProps {
  value: ChatHours[];
  onChange: (hours: ChatHours[]) => void;
  // Per-day message, keyed by getDay() number.
  errors?: Partial<Record<number, string>>;
}

const DEFAULT_OPEN = "08:30";
const DEFAULT_CLOSE = "17:00";

/** One row per weekday: a switch for open, then opening and closing times. */
export function ChatHoursEditor({ value, onChange, errors }: ChatHoursEditorProps) {
  const idBase = useId();
  const byDay = new Map(value.map((h) => [h.day, h]));

  const setDay = (day: number, next: ChatHours | null) =>
    onChange([...value.filter((h) => h.day !== day), ...(next ? [next] : [])].sort((a, b) => a.day - b.day));

  return (
    <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-bg-2/40">
      {CHAT_WEEKDAYS.map(({ day, label }) => {
        const row = byDay.get(day);
        const switchId = `${idBase}-${day}`;
        return (
          <div key={day} className="px-3 py-3 sm:px-4">
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:gap-4">
              <div className="flex items-center gap-3 sm:w-36 sm:shrink-0">
                <Switch
                  bare
                  id={switchId}
                  checked={Boolean(row)}
                  onCheckedChange={(on) => setDay(day, on ? { day, open: DEFAULT_OPEN, close: DEFAULT_CLOSE } : null)}
                />
                <Label
                  htmlFor={switchId}
                  className={cn("cursor-pointer text-sm font-medium", row ? "text-fg" : "text-fg/55")}
                >
                  {label}
                </Label>
              </div>
              {row ? (
                <div className="flex flex-1 items-center gap-1.5 sm:gap-2">
                  <Input
                    type="time"
                    value={row.open}
                    onChange={(e) => setDay(day, { ...row, open: e.target.value })}
                    aria-label={`${label} opening time`}
                    className="min-w-0 flex-1 px-2.5 tabular-nums sm:px-3"
                  />
                  <span className="shrink-0 text-xs text-fg/45">to</span>
                  <Input
                    type="time"
                    value={row.close}
                    onChange={(e) => setDay(day, { ...row, close: e.target.value })}
                    aria-label={`${label} closing time`}
                    className="min-w-0 flex-1 px-2.5 tabular-nums sm:px-3"
                  />
                </div>
              ) : (
                <span className="text-sm text-fg/45 sm:flex-1">Closed all day</span>
              )}
            </div>
            {errors?.[day] && <p className="mt-1.5 text-xs text-danger">{errors[day]}</p>}
          </div>
        );
      })}
    </div>
  );
}
