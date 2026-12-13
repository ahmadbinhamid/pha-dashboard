import { Input } from "@/components/ui/Input";
import { Switch } from "@/components/ui/Switch";
import { CHAT_WEEKDAYS } from "@/config/chat";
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
  const byDay = new Map(value.map((h) => [h.day, h]));

  const setDay = (day: number, next: ChatHours | null) =>
    onChange([...value.filter((h) => h.day !== day), ...(next ? [next] : [])].sort((a, b) => a.day - b.day));

  return (
    <div className="divide-y divide-border rounded-xl border border-border">
      {CHAT_WEEKDAYS.map(({ day, label }) => {
        const row = byDay.get(day);
        return (
          <div key={day} className="flex flex-wrap items-center gap-3 px-3 py-2">
            <Switch
              size="sm"
              checked={Boolean(row)}
              onCheckedChange={(on) => setDay(day, on ? { day, open: DEFAULT_OPEN, close: DEFAULT_CLOSE } : null)}
              label={label}
              className="w-36"
            />
            {row ? (
              <div className="flex items-center gap-2">
                <Input
                  type="time"
                  value={row.open}
                  onChange={(e) => setDay(day, { ...row, open: e.target.value })}
                  aria-label={`${label} opening time`}
                  className="w-32"
                />
                <span className="text-xs text-fg/45">to</span>
                <Input
                  type="time"
                  value={row.close}
                  onChange={(e) => setDay(day, { ...row, close: e.target.value })}
                  aria-label={`${label} closing time`}
                  className="w-32"
                />
              </div>
            ) : (
              <span className="text-xs text-fg/45">Closed</span>
            )}
            {errors?.[day] && <span className="w-full text-xs text-danger">{errors[day]}</span>}
          </div>
        );
      })}
    </div>
  );
}
