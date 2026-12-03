import { Skeleton } from "@/components/ui/Skeleton";

/** Product editor layout placeholder while the product loads. */
export function ProductEditSkeleton() {
  return (
    <div className="space-y-5 pb-24">
      <div className="space-y-2">
        <Skeleton className="h-3 w-32" />
        <div className="flex items-center justify-between">
          <div className="space-y-1.5">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-3 w-24" />
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-8 w-20" />
            <Skeleton className="h-8 w-16" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="space-y-4 rounded-xs border border-border bg-card p-5">
              <Skeleton className="h-4 w-36" />
              <Skeleton className="h-10 w-full" />
              {i === 0 && <Skeleton className="h-32 w-full" />}
            </div>
          ))}
        </div>
        <div className="space-y-5">
          {[1, 2, 3].map((i) => (
            <div key={i} className="rounded-xs border border-border bg-card p-5 space-y-3">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-full" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
