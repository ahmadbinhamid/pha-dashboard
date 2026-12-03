import { useEffect, useState } from "react";
import { Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { cn } from "@/utils/cn";

interface QuantityStepperProps {
  value: number;
  onChange: (value: number) => void;
  // A negative min allows signed values, e.g. a stock adjustment.
  min?: number;
  // null = no cap (unlimited/untracked stock)
  max?: number | null;
  // Lets the count be typed too; commits on blur or Enter.
  editable?: boolean;
  disabled?: boolean;
  size?: "sm" | "md";
  // Stretches to its container, the count taking the spare width.
  fullWidth?: boolean;
  autoFocus?: boolean;
  className?: string;
}

const SIZE = {
  sm: { button: "h-8 w-8", icon: "h-3.5 w-3.5", input: "h-8 w-12 text-sm", count: "w-9 text-sm" },
  md: { button: "h-10 w-10", icon: "h-4 w-4", input: "h-10 w-16 text-base font-semibold", count: "w-12 text-base font-semibold" },
};

/** -/+ count control, optionally typeable, clamped to min/max. */
export function QuantityStepper({
  value,
  onChange,
  min = 1,
  max = null,
  editable = false,
  disabled,
  size = "sm",
  fullWidth = false,
  autoFocus,
  className,
}: QuantityStepperProps) {
  const [draft, setDraft] = useState(String(value));
  useEffect(() => setDraft(String(value)), [value]);
  const clamp = (n: number) => Math.max(min, max != null ? Math.min(max, n) : n);
  const atMin = value <= min;
  const atMax = max != null && value >= max;
  const sz = SIZE[size];
  const signed = min < 0;

  function commit() {
    const parsed = parseInt(draft, 10);
    // An unparseable draft ("", "-") falls back to the current value.
    const n = Number.isNaN(parsed) ? value : clamp(parsed);
    setDraft(String(n));
    if (n !== value) onChange(n);
  }

  return (
    <div
      className={cn(
        "items-center overflow-hidden rounded-xs border border-border",
        fullWidth ? "flex w-full" : "inline-flex",
        className,
      )}
    >
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="Decrease quantity"
        disabled={disabled || atMin}
        onClick={() => onChange(clamp(value - 1))}
        className={cn("shrink-0 rounded-none text-fg/60", sz.button)}
      >
        <Minus className={sz.icon} />
      </Button>
      {editable ? (
        <Input
          // Text + numeric keypad: no native spinner beside the -/+ buttons.
          type="text"
          inputMode={signed ? "text" : "numeric"}
          variant="ghost"
          size="sm"
          value={draft}
          disabled={disabled}
          autoFocus={autoFocus}
          onChange={(e) => setDraft(e.target.value.replace(signed ? /(?!^-)[^\d]/g : /\D/g, ""))}
          onBlur={commit}
          onKeyDown={(e) => e.key === "Enter" && commit()}
          aria-label="Quantity"
          className={cn("rounded-none px-1 text-center tabular-nums", sz.input, fullWidth && "w-auto flex-1")}
        />
      ) : (
        <span className={cn("text-center tabular-nums text-fg", sz.count, fullWidth && "flex-1")}>{value}</span>
      )}
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="Increase quantity"
        disabled={disabled || atMax}
        onClick={() => onChange(clamp(value + 1))}
        className={cn("shrink-0 rounded-none text-fg/60", sz.button)}
      >
        <Plus className={sz.icon} />
      </Button>
    </div>
  );
}
