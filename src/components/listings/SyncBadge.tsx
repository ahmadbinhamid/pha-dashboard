import { Badge } from "@/components/ui/Badge";
import type { ListingSyncStatus } from "@/types/marketplace";
import { LISTING_SYNC_STATUS_CONFIG } from "@/config/listingStatus";

interface SyncBadgeProps {
  status: ListingSyncStatus;
  // Platform prefix (e.g. "eBay: Live") so grouped badges name their channel.
  label?: string;
}

export function SyncBadge({ status, label }: SyncBadgeProps) {
  const cfg = LISTING_SYNC_STATUS_CONFIG[status];
  const text = cfg?.label ?? status;
  return <Badge variant={cfg?.variant ?? "muted"}>{label ? `${label}: ${text}` : text}</Badge>;
}
