import type { ReactNode } from "react";
import { Card, CardContent } from "@/components/ui/Card";

/** Centred pay-page frame: a status message, or the page content. */
export function PayOrderStatusShell({ message, children }: { message?: string; children?: ReactNode }) {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-bg p-4">
      <div className="w-full max-w-md">
        {message ? (
          <Card>
            <CardContent>
              <p className="text-sm text-fg/65">{message}</p>
            </CardContent>
          </Card>
        ) : (
          children
        )}
      </div>
    </div>
  );
}
