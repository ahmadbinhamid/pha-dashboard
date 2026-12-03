import { formatCurrencyFromCents } from "@/utils/format";

export function RefundSummaryRow({ label, value, muted }: { label: string; value: number; muted?: boolean }) {
  return (
    <div className={`flex items-center justify-between ${muted ? "text-fg/50" : "text-fg/70"}`}>
      <span>{label}</span>
      <span>{formatCurrencyFromCents(value)}</span>
    </div>
  );
}
