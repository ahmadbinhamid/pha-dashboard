
// Caps label over a value, for the bank-details grid.
export function InvoiceFieldBlock({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-print-label font-bold uppercase tracking-[0.12em]">
        {label}
      </div>
      <div className="mt-1 text-print-field">
        {value}
      </div>
    </div>
  );
}
