import { formatCurrencyFromCents } from "@/utils/format";
import { RefundSummaryRow } from "@/components/refunds/RefundSummaryRow";

// refund-redesign-spec.md §7: the client computes no money — post the intent, render what the server returns. Before submit, shows an estimate from /refundable's own figures, never re-derived discount/GST; the authoritative total comes only from the POST response.
export interface RefundSummaryFigures {
  items: number; // cents
  shipping: number;
  adjustment: number;
  gst: number;
  total: number;
}

export function RefundSummary({ figures, isEstimate }: { figures: RefundSummaryFigures; isEstimate: boolean }) {
  return (
    <div className="rounded-xs border border-border bg-bg-2 p-3 text-sm">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-fg/45">Summary</span>
        {isEstimate && <span className="text-xs text-fg/45">Estimate — final total confirmed on submit</span>}
      </div>
      <div className="space-y-1">
        <RefundSummaryRow label="Items" value={figures.items} />
        {figures.shipping !== 0 && <RefundSummaryRow label="Shipping" value={figures.shipping} />}
        {figures.adjustment !== 0 && <RefundSummaryRow label="Adjustment" value={figures.adjustment} />}
        <RefundSummaryRow label="GST (included)" value={figures.gst} muted />
        <div className="mt-1.5 flex items-center justify-between border-t border-border pt-1.5 text-base font-semibold text-fg">
          <span>Total refund</span>
          <span>{formatCurrencyFromCents(figures.total)}</span>
        </div>
      </div>
    </div>
  );
}

