export function PageHeader({
  title,
  description,
  children,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        {/* A step smaller on phones so the title doesn't eat the screen. */}
        <h1 className="text-lg font-semibold tracking-tight sm:text-xl">{title}</h1>
        {description ? <p className="mt-0.5 text-xs text-fg/55 sm:mt-1 sm:text-sm">{description}</p> : null}
      </div>
      {children ? <div className="flex flex-wrap items-center gap-2 self-start sm:shrink-0 sm:self-auto">{children}</div> : null}
    </div>
  );
}
