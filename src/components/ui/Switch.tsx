import * as React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/utils/cn";
import { useFieldDensity } from "@/components/ui/FieldDensity";

export type SwitchProps = {
  id?: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label?: string;
  description?: string;
  disabled?: boolean;
  // Spinner + locked while an instant-save toggle's mutation is in flight.
  loading?: boolean;
  size?: "sm" | "md";
  /** Just the toggle, no bordered row, e.g. inside a menu. */
  bare?: boolean;
  className?: string;
};

const TRACK = { sm: "h-4 w-7", md: "h-5 w-9" };
const KNOB = { sm: "h-3 w-3", md: "h-4 w-4" };
const KNOB_ON = { sm: "translate-x-3.5", md: "translate-x-4.5" };

export function Switch({
  id,
  checked,
  onCheckedChange,
  label,
  description,
  disabled,
  loading,
  size = "md",
  bare = false,
  className,
}: SwitchProps) {
  const innerId = React.useId();
  const switchId = id ?? innerId;
  // Compact: an input-height row (h-9) so it lines up beside text fields.
  const compact = useFieldDensity() === "compact";

  const toggle = (
    <button
      type="button"
      id={switchId}
      role="switch"
      aria-checked={checked}
      aria-busy={loading}
      disabled={disabled || loading}
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        "relative shrink-0 rounded-full",
        TRACK[size],
        "transition-colors duration-200",
        "outline-none! focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
        "disabled:pointer-events-none disabled:opacity-50",
        checked ? "bg-accent" : "bg-fg/20",
      )}
    >
      {loading ? (
        <Loader2 className="absolute inset-0 m-auto h-3 w-3 animate-spin text-white" />
      ) : (
        <span
          className={cn(
            "absolute top-0.5 left-0 rounded-full bg-white shadow-sm transition-transform duration-200",
            KNOB[size],
            checked ? KNOB_ON[size] : "translate-x-0.5",
          )}
        />
      )}
    </button>
  );
  if (bare) return toggle;

  return (
    <div
      className={cn(
        "flex justify-between gap-4 rounded-xl border border-border bg-bg-2/40",
        compact ? "min-h-9 items-center px-3 py-1.5" : "items-start px-4 py-3",
        className,
      )}
    >
      {(label || description) ? (
        <div className="min-w-0">
          {label ? (
            <label htmlFor={switchId} className={cn("cursor-pointer font-medium text-fg", compact ? "text-compact" : "text-sm")}>
              {label}
            </label>
          ) : null}
          {description ? (
            <p className="mt-0.5 text-xs text-fg/55">{description}</p>
          ) : null}
        </div>
      ) : null}
      {toggle}
    </div>
  );
}
