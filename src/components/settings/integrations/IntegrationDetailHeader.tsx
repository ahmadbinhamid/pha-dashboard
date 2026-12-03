import { BreadcrumbNav } from "@/components/ui/BreadcrumbNav";
import { IntegrationIcon } from "@/components/settings/integrations/IntegrationIcon";
import { IntegrationStatusBadge } from "@/components/settings/integrations/IntegrationStatusBadge";
import { integrationPath, type IntegrationDefinition } from "@/config/integrations";
import type { IntegrationState } from "@/types/integration";

interface IntegrationDetailHeaderProps {
  integration: IntegrationDefinition;
  state: IntegrationState;
  logoUrl?: string | null;
}

/** Name, status and purpose of the integration being edited. */
export function IntegrationDetailHeader({ integration, state, logoUrl }: IntegrationDetailHeaderProps) {
  return (
    <div className="space-y-4">
      <BreadcrumbNav showBack={false} items={[{ label: "Integrations", href: integrationPath() }, { label: integration.name }]} />
      <div className="flex items-start gap-4">
        <IntegrationIcon integration={integration} logoUrl={logoUrl} size="lg" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold text-fg">{integration.name}</h2>
            <IntegrationStatusBadge status={state.status} />
          </div>
          <p className="mt-1 text-sm text-fg/60">{integration.description}</p>
        </div>
      </div>
    </div>
  );
}
