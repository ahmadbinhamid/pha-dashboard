import { useRegisterSW } from "virtual:pwa-register/react";
import { RefreshCw } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

// Dashboard tabs stay open for days, so poll instead of waiting for a reload.
const UPDATE_CHECK_MS = 60 * 60 * 1000;

/** Offers a reload when a new deploy's service worker is waiting. */
export function PwaUpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      if (!registration) return;
      setInterval(() => void registration.update(), UPDATE_CHECK_MS);
    },
  });

  if (!needRefresh) return null;

  return (
    <Card
      role="status"
      className="fixed inset-x-4 bottom-4 z-50 flex items-center gap-3 p-3 sm:left-auto sm:w-96"
    >
      <RefreshCw className="h-4 w-4 shrink-0 text-accent" />
      <div className="min-w-0 flex-1">
        <div className="text-sm font-semibold">Update available</div>
        <div className="text-xs text-fg/65">Reload to get the latest version.</div>
      </div>
      <Button variant="ghost" size="sm" onClick={() => setNeedRefresh(false)}>
        Later
      </Button>
      <Button size="sm" onClick={() => void updateServiceWorker(true)}>
        Reload
      </Button>
    </Card>
  );
}
