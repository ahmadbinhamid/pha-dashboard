import { Button } from "@/components/ui/Button";
import { SaveStatusText } from "@/components/shared/SaveStatusText";

export interface FormSaveActionsProps {
  dirty: boolean;
  saving: boolean;
  onDiscard: () => void;
  // Submits this <form> by id, so the buttons can live outside it.
  formId?: string;
  // Used instead of formId by forms that aren't a <form>.
  onSave?: () => void;
  // A record that doesn't exist yet: Save is always on, Discard reads Cancel.
  isNew?: boolean;
  saveLabel?: string;
  // Blocks saving for reasons other than "nothing changed".
  saveDisabled?: boolean;
  // Last save failure, for forms that don't toast it.
  error?: string | null;
}

/** The app's Save/Discard pair, with an unsaved-changes hint. */
export function FormSaveActions({
  dirty,
  saving,
  onDiscard,
  formId,
  onSave,
  isNew = false,
  saveLabel,
  saveDisabled = false,
  error = null,
}: FormSaveActionsProps) {
  const label = saveLabel ?? (isNew ? "Create" : "Save changes");
  return (
    <div className="flex items-center gap-2 whitespace-nowrap">
      <SaveStatusText isSuccess={false} error={error} />
      {dirty && !isNew ? (
        <span className="mr-1 hidden items-center gap-2 text-sm text-fg/70 sm:flex">
          <span aria-hidden="true" className="h-2 w-2 rounded-full bg-warn" />
          Unsaved changes
        </span>
      ) : null}
      {isNew || dirty ? (
        <Button type="button" variant="secondary" size="sm" onClick={onDiscard} disabled={saving}>
          {isNew ? "Cancel" : "Discard"}
        </Button>
      ) : null}
      <Button
        type={formId ? "submit" : "button"}
        form={formId}
        size="sm"
        onClick={formId ? undefined : onSave}
        disabled={saving || saveDisabled || (!isNew && !dirty)}
      >
        {saving ? "Saving…" : label}
      </Button>
    </div>
  );
}
