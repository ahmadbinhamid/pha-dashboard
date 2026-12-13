import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { slugify } from "@/lib/seo/seoText";

interface SlugFieldProps {
  value: string;
  onChange: (slug: string) => void;
  // Live slug, to tell staff a redirect will be added.
  savedSlug: string;
  // e.g. "/product/"
  prefix: string;
  locked: boolean;
  disabled?: boolean;
}

/** The item's storefront URL; edits fix it so renames keep it. */
export function SlugField({ value, onChange, savedSlug, prefix, locked, disabled }: SlugFieldProps) {
  const next = slugify(value);
  const changed = next !== savedSlug;
  const hint = changed
    ? next
      ? "The old address will redirect here automatically."
      : "Use letters or numbers"
    : locked
      ? "Set by hand, so renaming keeps this address."
      : "Follows the name until you change it here.";

  return (
    <FormField label="URL" hint={hint}>
      <div className="flex min-w-0 items-center gap-2">
        <span className="shrink-0 truncate text-sm text-fg/50" title={prefix}>
          {prefix}
        </span>
        <Input value={value} onChange={(e) => onChange(e.target.value)} onBlur={() => onChange(next)} disabled={disabled} />
      </div>
    </FormField>
  );
}
