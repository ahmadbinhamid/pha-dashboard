
// One totals-ledger line: label left, figure right.
export function InvoiceTotalRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-[5px]">
      <span className="text-2xs">{label}</span>
      <span className="whitespace-nowrap text-2xs tabular-nums">{value}</span>
    </div>
  );
}
