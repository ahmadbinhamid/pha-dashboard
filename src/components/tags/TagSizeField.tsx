import { useState } from "react";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { SingleSelect } from "@/components/ui/SingleSelect";
import { CUSTOM_TAG_SIZE, TAG_SIZE_HINT, TAG_SIZE_LIMITS_MM, TAG_SIZE_OPTIONS, isPresetTagSize, parseTagSize } from "@/config/productTag";

interface TagSizeFieldProps {
  // "widthxheight" in mm; may be half-typed while a custom size is entered.
  value: string;
  onChange: (size: string) => void;
}

/** Label size: a common one from the list, or typed in mm. */
export function TagSizeField({ value, onChange }: TagSizeFieldProps) {
  // A custom size may match a preset while typing; stay on the inputs.
  const [typing, setTyping] = useState(false);
  const custom = typing || !isPresetTagSize(value);
  const [width = "", height = ""] = value.split("x");

  return (
    <>
      <FormField label="Label size (W × H)">
        <SingleSelect
          options={TAG_SIZE_OPTIONS}
          value={custom ? CUSTOM_TAG_SIZE : value}
          onChange={(next) => {
            setTyping(next === CUSTOM_TAG_SIZE);
            if (next !== CUSTOM_TAG_SIZE) onChange(next);
          }}
          aria-label="Label size"
        />
      </FormField>
      {custom && (
        <FormField label="Custom size (mm)" hint={TAG_SIZE_HINT} error={parseTagSize(value) ? undefined : TAG_SIZE_HINT}>
          <div className="flex items-center gap-2">
            <Input
              type="number"
              step={0.1}
              {...TAG_SIZE_LIMITS_MM.width}
              value={width}
              onChange={(e) => onChange(`${e.target.value}x${height}`)}
              aria-label="Width in mm"
              placeholder="Width"
            />
            <span className="text-sm text-fg/55">×</span>
            <Input
              type="number"
              step={0.1}
              {...TAG_SIZE_LIMITS_MM.height}
              value={height}
              onChange={(e) => onChange(`${width}x${e.target.value}`)}
              aria-label="Height in mm"
              placeholder="Height"
            />
          </div>
        </FormField>
      )}
    </>
  );
}
