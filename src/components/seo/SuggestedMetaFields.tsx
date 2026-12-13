import type { UseFormRegisterReturn } from "react-hook-form";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { MetaLengthCounter } from "@/components/seo/MetaLengthCounter";
import { META_LIMITS } from "@/config/seo";
import type { PageMeta } from "@/types/seo";

interface SuggestedMetaFieldsProps {
  value: PageMeta | undefined;
  suggestion: PageMeta;
  titleField: UseFormRegisterReturn;
  descriptionField: UseFormRegisterReturn;
  // Copies the suggestion in, so staff can tweak rather than retype.
  onUseSuggestion: (field: keyof PageMeta, text: string) => void;
  // Templates hold {tokens}, so their lengths aren't meaningful.
  showCounters?: boolean;
  disabled?: boolean;
}

/** Title + description that show, and count, the text a blank renders. */
export function SuggestedMetaFields({
  value,
  suggestion,
  titleField,
  descriptionField,
  onUseSuggestion,
  showCounters = true,
  disabled,
}: SuggestedMetaFieldsProps) {
  const title = value?.meta_title ?? "";
  const description = value?.meta_description ?? "";

  const editSuggestion = (field: keyof PageMeta, current: string) =>
    !current && !disabled ? (
      <Button type="button" variant="link" size="inline" onClick={() => onUseSuggestion(field, suggestion[field])}>
        Edit suggestion
      </Button>
    ) : null;

  const counter = (length: number, ideal: number, min?: number) =>
    showCounters ? <MetaLengthCounter length={length} ideal={ideal} min={min} /> : null;

  return (
    <div className="space-y-4">
      <FormField
        label="Search title"
        hint={title ? undefined : "Blank uses the suggestion shown"}
        aside={
          <span className="flex items-center gap-3">
            {editSuggestion("meta_title", title)}
            {counter((title || suggestion.meta_title).length, META_LIMITS.title)}
          </span>
        }
      >
        <Input {...titleField} placeholder={suggestion.meta_title} maxLength={META_LIMITS.titleMax} />
      </FormField>
      <FormField
        label="Search description"
        hint={description ? undefined : "Blank uses the suggestion shown"}
        aside={
          <span className="flex items-center gap-3">
            {editSuggestion("meta_description", description)}
            {counter((description || suggestion.meta_description).length, META_LIMITS.description, 70)}
          </span>
        }
      >
        <Textarea size="sm" {...descriptionField} placeholder={suggestion.meta_description} maxLength={META_LIMITS.descriptionMax} />
      </FormField>
    </div>
  );
}
