import type { ReactNode } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/Card";

interface LivePreviewLayoutProps {
  preview: ReactNode;
  // "side" for compact previews; "top" for full-width ones like a strip.
  placement: "side" | "top";
  // Dimmed preview plus a note, when the feature is switched off.
  off?: boolean;
  children: ReactNode;
}

const OFF_NOTE = "Switched off, so shoppers don't see this right now.";

/** An editor whose live preview stays in view while the form scrolls. */
export function LivePreviewLayout({ preview, placement, off = false, children }: LivePreviewLayoutProps) {
  const body = <div className={off ? "opacity-50" : undefined}>{preview}</div>;

  if (placement === "top") {
    return (
      <div className="space-y-4">
        <div className="sticky top-below-header z-10 space-y-1.5 rounded-2xl border border-border bg-card p-3 shadow-card">
          <p className="text-xs font-medium text-fg/55">Live preview{off ? ` · ${OFF_NOTE}` : ""}</p>
          {body}
        </div>
        {children}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-5">
      {/* Preview leads on phones, where a column after the form goes unseen. */}
      <div className="min-w-0 lg:col-span-3">{children}</div>
      <Card className="order-first lg:order-last lg:sticky lg:top-below-header lg:col-span-2">
        <CardHeader title="Live preview" description={off ? OFF_NOTE : "Updates as you type."} />
        <CardContent>{body}</CardContent>
      </Card>
    </div>
  );
}
