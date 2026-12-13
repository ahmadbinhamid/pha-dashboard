
// Small-caps, wide-tracked section label (e.g. "SHIP TO").
export function InvoiceSectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="text-print-heading font-bold uppercase tracking-[0.16em]">
      {children}
    </div>
  );
}
