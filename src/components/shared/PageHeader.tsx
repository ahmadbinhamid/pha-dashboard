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
    // Phones: actions share the title's row when they fit, description below.
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 sm:grid sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-y-0">
      {/* A step smaller on phones so the title doesn't eat the screen. */}
      <h1 className="min-w-0 text-lg font-semibold tracking-tight sm:col-start-1 sm:row-start-1 sm:text-xl">{title}</h1>
      {children ? (
        <div className="flex flex-wrap items-center gap-2 sm:col-start-2 sm:row-span-2 sm:row-start-1">{children}</div>
      ) : null}
      {description ? (
        <p className="w-full text-xs text-fg/55 max-sm:-mt-1.5 sm:col-start-1 sm:row-start-2 sm:mt-1 sm:text-sm">{description}</p>
      ) : null}
    </div>
  );
}
