import { Can } from "@/components/auth/Can";
import { FormSaveActions, type FormSaveActionsProps } from "@/components/shared/FormSaveActions";
import { PageHeaderActions } from "@/context/pageHeaderActions";
import { PERMISSIONS, type Permission } from "@/config/permissions";

interface IntegrationFormActionsProps extends FormSaveActionsProps {
  permission?: Permission;
}

/** An integration form's Save/Discard, in the page header. */
export function IntegrationFormActions({ permission = PERMISSIONS.integrations.update, ...actions }: IntegrationFormActionsProps) {
  return (
    <PageHeaderActions>
      <Can permission={permission}>
        <FormSaveActions {...actions} />
      </Can>
    </PageHeaderActions>
  );
}
