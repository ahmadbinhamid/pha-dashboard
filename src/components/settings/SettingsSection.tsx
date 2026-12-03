import { Card } from "@/components/ui/Card";
import { cn } from "@/utils/cn";

// One titled block of settings: heading, explainer, then an optional footer.
export function SettingsSection({
  title,
  description,
  right,
  footer,
  footerDivider = true,
  className,
  children,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  /** Status chip or small action, aligned opposite the title. */
  right?: React.ReactNode;
  /** Action row, divided off at the foot of the card (usually Reset + Save). */
  footer?: React.ReactNode;
  /** False drops the hairline above `footer`, when it reads as its own block. */
  footerDivider?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Card className={cn("p-5 sm:p-6", className)}>
      {/* Wraps: a wide action drops below the title instead of squeezing it. */}
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
        <div className="min-w-48 flex-1">
          <h2 className="text-base font-bold text-fg">{title}</h2>
          {description ? <p className="mt-1 text-xs text-fg/55">{description}</p> : null}
        </div>
        {right ? <div className="shrink-0">{right}</div> : null}
      </div>

      <div className="mt-5">{children}</div>

      {footer ? (
        <div className={cn("mt-6 flex items-center justify-end gap-3", footerDivider && "border-t border-border pt-4")}>
          {footer}
        </div>
      ) : null}
    </Card>
  );
}

// Two-column settings field grid; one column below `sm`.
export function SettingsFieldGrid({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2", className)}>{children}</div>;
}
