import { Braces } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/ActionsMenu";
import { MERGE_TAGS } from "@/config/campaigns";

interface MergeTagMenuProps {
  onInsert: (tag: string) => void;
  disabled?: boolean;
}

/** "Personalise" menu: picks a merge tag such as {{first_name|there}}. */
export function MergeTagMenu({ onInsert, disabled }: MergeTagMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" disabled={disabled}>
          <Braces className="h-3.5 w-3.5" />
          Personalise
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {MERGE_TAGS.map((o) => (
          <DropdownMenuItem key={o.name} onSelect={() => onInsert(o.insert)}>
            <span>{o.label}</span>
            <span className="ml-auto font-mono text-2xs text-fg/45">{o.insert}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
