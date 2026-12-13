import { Copy, Pencil, Trash2 } from "lucide-react";
import {
  ActionsMenuTrigger,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/ActionsMenu";
import { PERMISSIONS } from "@/config/permissions";
import { useMyAccess } from "@/hooks/useMyAccess";

interface TemplateActionsMenuProps {
  name: string;
  onRename: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}

/** Rename, copy or delete one saved template; hidden without rights. */
export function TemplateActionsMenu({ name, onRename, onDuplicate, onDelete }: TemplateActionsMenuProps) {
  const { can } = useMyAccess();
  const canRename = can(PERMISSIONS.campaigns.update);
  const canCopy = can(PERMISSIONS.campaigns.create);
  const canDelete = can(PERMISSIONS.campaigns.delete);
  if (!canRename && !canCopy && !canDelete) return null;
  return (
    <DropdownMenu>
      <ActionsMenuTrigger label={`Actions for ${name}`} className="absolute right-2 top-2 bg-card/90 shadow-sm backdrop-blur-sm" />
      <DropdownMenuContent align="end">
        {canRename && (
          <DropdownMenuItem onSelect={onRename}>
            <Pencil className="h-3.5 w-3.5 text-fg/50" />
            Rename
          </DropdownMenuItem>
        )}
        {canCopy && (
          <DropdownMenuItem onSelect={onDuplicate}>
            <Copy className="h-3.5 w-3.5 text-fg/50" />
            Duplicate
          </DropdownMenuItem>
        )}
        {canDelete && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem destructive onSelect={onDelete}>
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
