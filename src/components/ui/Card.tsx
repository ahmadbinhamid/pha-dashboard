import { cn } from "@/utils/cn";

export function Card({
  className,
  children,
  ...rest
}: React.HTMLAttributes<HTMLDivElement> & {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    // A border, not an inset ring: full-bleed children painted over the ring.
    <div className={cn("rounded-2xl border border-border bg-card shadow-card", className)} {...rest}>
      {children}
    </div>
  );
}

export function CardHeader({
  className,
  title,
  description,
  right,
}: {
  className?: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  right?: React.ReactNode;
}) {
  return (
    // Wraps: a wide action drops below the title instead of squeezing it.
    <div
      className={cn(
        "flex flex-wrap items-start justify-between gap-3 border-b border-border px-4 py-4 sm:gap-4 sm:px-5",
        className,
      )}
    >
      <div className="min-w-48 flex-1">
        <div className="text-sm font-semibold">{title}</div>
        {description ? <div className="mt-1 text-xs text-fg/65">{description}</div> : null}
      </div>
      {right ? <div className="shrink-0">{right}</div> : null}
    </div>
  );
}

export function CardContent({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return <div className={cn("px-4 py-4 sm:px-5 sm:py-4", className)}>{children}</div>;
}

