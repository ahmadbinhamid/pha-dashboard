import { cn } from "@/utils/cn";

interface SettingsFieldGridProps {
  className?: string;
  children: React.ReactNode;
}

/** Two-column settings field grid; one column below `sm`. */
export function SettingsFieldGrid({ className, children }: SettingsFieldGridProps) {
  return <div className={cn("grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2", className)}>{children}</div>;
}
