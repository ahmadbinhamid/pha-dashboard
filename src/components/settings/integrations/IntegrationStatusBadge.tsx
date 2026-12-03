import { Badge } from "@/components/ui/Badge";
import { Skeleton } from "@/components/ui/Skeleton";
import { INTEGRATION_STATUS_BADGE } from "@/config/integrations";
import type { IntegrationStatus } from "@/types/integration";

/** Connection status pill; a placeholder while the status loads. */
export function IntegrationStatusBadge({ status }: { status: IntegrationStatus }) {
  if (status === "loading") return <Skeleton className="h-5 w-20 rounded-full" />;
  const { label, variant } = INTEGRATION_STATUS_BADGE[status];
  return (
    <Badge variant={variant} className="px-2 py-0.5 text-2xs">
      {label}
    </Badge>
  );
}
