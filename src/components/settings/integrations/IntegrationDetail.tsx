import { IntegrationDetailHeader } from "@/components/settings/integrations/IntegrationDetailHeader";
import { IntegrationSetupGuide } from "@/components/settings/integrations/IntegrationSetupGuide";
import type { IntegrationDefinition } from "@/config/integrations";
import type { IntegrationState } from "@/types/integration";
import type { TenantSettings } from "@/types/tenantSettings";
import { IntegrationBody } from "@/components/settings/integrations/IntegrationBody";

interface IntegrationDetailProps {
  integration: IntegrationDefinition;
  state: IntegrationState;
  settings?: TenantSettings;
}

/** One integration's page: header, its form, and what it needs. */
export function IntegrationDetail({ integration, state, settings }: IntegrationDetailProps) {
  const body = <IntegrationBody integration={integration} settings={settings} />;
  // The guide is for first-time setup; once connected it's just noise.
  const needs = state.status === "connected" ? undefined : integration.needs;

  return (
    <div className="space-y-6">
      <IntegrationDetailHeader integration={integration} state={state} logoUrl={settings?.logo_url} />
      {needs ? (
        <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_15rem]">
          <div className="min-w-0">{body}</div>
          <div className="order-first xl:order-last">
            <IntegrationSetupGuide needs={needs} />
          </div>
        </div>
      ) : (
        body
      )}
    </div>
  );
}
