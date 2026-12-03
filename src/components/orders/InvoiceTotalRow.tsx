
// One totals-ledger line: label left, figure right.
export function InvoiceTotalRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-[5px]">
      <span className="text-[11px]">{label}</span>
      <span className="whitespace-nowrap text-[11px] tabular-nums">{value}</span>
    </div>
  );
}
