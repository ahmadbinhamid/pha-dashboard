import type { ReactNode } from "react";
import { Card } from "@/components/ui/Card";

/** Centred card frame for the invite acceptance flow. */
export function InviteShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-bg p-4">
      <Card className="w-full max-w-md p-6 sm:p-8">{children}</Card>
    </div>
  );
}
