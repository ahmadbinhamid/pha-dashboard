import { INVOICE_COLORS } from "@/config/invoicePrint";

// One header meta cell, hairline-divided from its neighbour.
export function InvoiceMetaCell({ label, value, first }: { label: string; value: string; first?: boolean }) {
  return (
    <div className={first ? "" : "border-l pl-5"} style={first ? undefined : { borderColor: INVOICE_COLORS.border }}>
      <div className="text-print-label font-bold uppercase tracking-[0.12em]">
        {label}
      </div>
      <div className="mt-1.5 text-print-value">
        {value}
      </div>
    </div>
  );
}
