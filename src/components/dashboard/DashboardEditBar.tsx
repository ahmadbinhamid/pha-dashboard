import { Check, Plus, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/Button";

interface DashboardEditBarProps {
  isSaving: boolean;
  canReset: boolean;
  onAdd: () => void;
  onReset: () => void;
  onCancel: () => void;
  onSave: () => void;
}

/** Stays in view while arranging, so Save is never a scroll away. */
export function DashboardEditBar({ isSaving, canReset, onAdd, onReset, onCancel, onSave }: DashboardEditBarProps) {
  return (
    <div className="sticky top-2 z-20 flex flex-wrap items-center gap-2 rounded-2xl border border-accent/40 bg-card px-4 py-2.5 shadow-lg">
      <p className="min-w-48 flex-1 text-xs text-fg/65">
        <span className="font-semibold text-fg">Customising your dashboard.</span>{" "}
        <span className="max-sm:hidden">Drag by the name, change the size, or hide what you don't need. Only you see these changes.</span>
      </p>
      <Button type="button" variant="secondary" size="sm" onClick={onAdd}>
        <Plus className="h-4 w-4" />
        Add widgets
      </Button>
      {canReset ? (
        <Button type="button" variant="ghost" size="sm" disabled={isSaving} onClick={onReset}>
          <RotateCcw className="h-4 w-4" />
          Reset
        </Button>
      ) : null}
      <Button type="button" variant="ghost" size="sm" disabled={isSaving} onClick={onCancel}>
        Cancel
      </Button>
      <Button type="button" size="sm" disabled={isSaving} onClick={onSave}>
        <Check className="h-4 w-4" />
        {isSaving ? "Saving…" : "Save"}
      </Button>
    </div>
  );
}
