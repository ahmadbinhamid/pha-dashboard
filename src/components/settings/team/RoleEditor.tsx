import { useCallback, useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Lock } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { SettingsFieldGrid } from "@/components/settings/SettingsFieldGrid";
import { SettingsSection } from "@/components/settings/SettingsSection";
import { PermissionMatrix } from "@/components/settings/team/PermissionMatrix";
import { FormSaveActions } from "@/components/shared/FormSaveActions";
import { useToast } from "@/context";
import { PageHeaderActions } from "@/context/pageHeaderActions";
import { createRole, updateRole } from "@/lib/api/access";
import { roleFormSchema } from "@/lib/validation/access";
import { ADMIN_ROLE_NAME } from "@/config/access";
import type { PermissionGroup, Role } from "@/types/access";

/** Create or edit a role; Admin is view-only, built-in Staff keeps its name. */
export function RoleEditor({
  role,
  groups,
  canSave,
  onDone,
}: {
  /** null = creating a new role. */
  role: Role | null;
  groups: PermissionGroup[];
  // roles.create for a new role, roles.update for an existing one.
  canSave: boolean;
  onDone: () => void;
}) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [name, setName] = useState(role?.name ?? "");
  const [description, setDescription] = useState(role?.description ?? "");
  const [permissions, setPermissions] = useState<string[]>(role?.permissions ?? []);
  const [error, setError] = useState<string | null>(null);

  const resetFields = useCallback(() => {
    setName(role?.name ?? "");
    setDescription(role?.description ?? "");
    setPermissions(role?.permissions ?? []);
    setError(null);
  }, [role]);

  useEffect(resetFields, [resetFields]);

  const dirty =
    name !== (role?.name ?? "") ||
    description !== (role?.description ?? "") ||
    [...permissions].sort().join() !== [...(role?.permissions ?? [])].sort().join();

  // The owner role always holds everything, so it's never edited.
  const isAdminRole = role?.name === ADMIN_ROLE_NAME;
  const readOnly = isAdminRole || !canSave;
  const nameLocked = readOnly || Boolean(role?.is_system);

  const mutation = useMutation({
    mutationFn: () => {
      // Built-in roles only change permissions; their name is fixed.
      if (role?.is_system) return updateRole(role._id, { permissions });
      const payload = { name, description: description || null, permissions };
      return role ? updateRole(role._id, payload) : createRole(payload);
    },
    onSuccess: () => {
      toast({ title: role ? "Role updated" : "Role created", tone: "success" });
      void queryClient.invalidateQueries({ queryKey: ["roles"] });
      onDone();
    },
    onError: (err: Error) => setError(err.message || "Couldn't save this role"),
  });

  const save = () => {
    const parsed = roleFormSchema.safeParse({ name, description, permissions });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check the form");
      return;
    }
    setError(null);
    mutation.mutate();
  };

  return (
    <div className="space-y-5">
      {readOnly ? null : (
        <PageHeaderActions>
          <FormSaveActions
            dirty={dirty}
            saving={mutation.isPending}
            onSave={save}
            isNew={!role}
            saveLabel={role ? "Save role" : "Create role"}
            onDiscard={role ? resetFields : onDone}
            error={error}
          />
        </PageHeaderActions>
      )}
      <Button variant="ghost" size="sm" className="gap-1.5 text-fg/60" onClick={onDone}>
        <ArrowLeft className="h-3.5 w-3.5" />
        All roles
      </Button>

      <SettingsSection
        title={role ? role.name : "New role"}
        description={
          isAdminRole
            ? "The owner role always has full access, so it can't be changed."
            : role?.is_system
              ? "A built-in role: choose what it can do; its name stays fixed."
              : "Name the role, then choose exactly what it can do."
        }
        right={role?.is_system ? <Badge variant="muted" className="gap-1.5"><Lock className="h-3 w-3" />Built in</Badge> : null}
      >
        <div className="space-y-5">
          <SettingsFieldGrid>
            <FormField label="Role name" required>
              <Input value={name} onChange={(e) => setName(e.target.value)} disabled={nameLocked} placeholder="e.g. Warehouse Lead" />
            </FormField>
            <FormField label="Description" hint="What this role is for — shown when assigning it.">
              <Textarea
                rows={2}
                value={description ?? ""}
                onChange={(e) => setDescription(e.target.value)}
                disabled={nameLocked}
                placeholder="Counts stock and picks orders, no pricing access."
              />
            </FormField>
          </SettingsFieldGrid>

          <div>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-fg">Permissions</h3>
              <span className="text-xs text-fg/50">{permissions.length} selected</span>
            </div>
            <PermissionMatrix groups={groups} selected={permissions} onChange={setPermissions} readOnly={readOnly} />
          </div>
        </div>
      </SettingsSection>
    </div>
  );
}
