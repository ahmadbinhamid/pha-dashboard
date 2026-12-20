import { useCallback, useEffect, useState } from "react";
import { notifyManager, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/Tooltip";
import { cn } from "@/utils/cn";

// Age in tooltip: background tabs pause TanStack's refetch with no sign of it.
const AGE_TICK_MS = 30_000;

function formatAge(updatedAt: number | null) {
  if (!updatedAt) return null;
  const minutes = Math.floor((Date.now() - updatedAt) / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export function RefreshControl({
  queryKeys,
  className,
  label = "Updated",
}: {
  /** Key prefixes covering the page's queries, e.g. [["reports"], ["dashboa... */
  queryKeys: QueryKey[];
  className?: string;
  /** Leading word of the tooltip, before the age. */
  label?: string;
}) {
  const queryClient = useQueryClient();
  const [state, setState] = useState<{ updatedAt: number | null; fetching: boolean }>({
    updatedAt: null,
    fetching: false,
  });
  // Re-render every 30s so "just now" doesn't stick as the page ages.
  const [, setTick] = useState(0);

  // Serialized so an inline array literal doesn't re-subscribe each render.
  const keysSignature = JSON.stringify(queryKeys);

  useEffect(() => {
    const keys = JSON.parse(keysSignature) as QueryKey[];

    const read = () => {
      const queries = keys.flatMap((queryKey) => queryClient.getQueryCache().findAll({ queryKey }));
      const stamps = queries.map((query) => query.state.dataUpdatedAt).filter(Boolean);
      setState({
        updatedAt: stamps.length ? Math.max(...stamps) : null,
        fetching: queries.some((query) => query.state.fetchStatus === "fetching"),
      });
    };

    read();
    // Deferred: a query can join the cache while another component renders.
    const unsubscribe = queryClient.getQueryCache().subscribe(() => notifyManager.schedule(read));
    const timer = setInterval(() => setTick((t) => t + 1), AGE_TICK_MS);
    return () => {
      unsubscribe();
      clearInterval(timer);
    };
  }, [queryClient, keysSignature]);

  const refresh = useCallback(() => {
    const keys = JSON.parse(keysSignature) as QueryKey[];
    for (const queryKey of keys) void queryClient.invalidateQueries({ queryKey });
  }, [queryClient, keysSignature]);

  const age = formatAge(state.updatedAt);
  const tooltip = state.fetching ? "Refreshing…" : age ? `${label} ${age}` : "Refresh data";

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className={cn("h-9 w-9", className)}
          // Not disabled: that swallows hover and hides the age tooltip.
          onClick={refresh}
          aria-label={tooltip}
        >
          <RefreshCw className={cn("h-4 w-4", state.fetching && "animate-spin")} />
        </Button>
      </TooltipTrigger>
      {/* No `title` on the button: it'd duplicate this as a native tooltip. */}
      <TooltipContent>{tooltip}</TooltipContent>
    </Tooltip>
  );
}
