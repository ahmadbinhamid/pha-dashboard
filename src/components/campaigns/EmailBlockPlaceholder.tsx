import type { ComponentType } from "react";

interface EmailBlockPlaceholderProps {
  icon: ComponentType<{ className?: string }>;
  label: string;
}

/** Stand-in on the builder canvas for a block that has no content yet. */
export function EmailBlockPlaceholder({ icon: Icon, label }: EmailBlockPlaceholderProps) {
  return (
    // currentColor: drawn in the email's own text colour, not the app theme.
    <div className="flex h-28 flex-col items-center justify-center gap-1 rounded-md border border-dashed border-current/25 bg-current/5 px-4 text-center text-xs">
      <Icon className="h-5 w-5 opacity-60" />
      <span className="opacity-70">{label}</span>
    </div>
  );
}
