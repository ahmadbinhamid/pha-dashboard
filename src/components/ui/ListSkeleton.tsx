import { Skeleton } from "@/components/ui/Skeleton";

interface ListSkeletonProps {
  rows?: number;
  // Leading square, e.g. a product or category thumbnail.
  thumb?: boolean;
}

// Staggered widths so placeholder rows don't read as identical.
const WIDTHS = ["w-44", "w-56", "w-32", "w-48", "w-36", "w-40"];

/** Placeholder rows for a list or table while its first page loads. */
export function ListSkeleton({ rows = 6, thumb = false }: ListSkeletonProps) {
  return (
    <div className="divide-y divide-border" aria-busy="true">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-4 px-5 py-3.5">
          {thumb && <Skeleton className="h-10 w-10 shrink-0" />}
          <Skeleton className={`h-3.5 max-w-full ${WIDTHS[i % WIDTHS.length]}`} />
          <Skeleton className="ml-auto h-5 w-16 shrink-0" />
        </div>
      ))}
    </div>
  );
}
