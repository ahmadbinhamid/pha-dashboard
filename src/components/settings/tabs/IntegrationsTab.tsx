import { Navigate } from "react-router-dom";
import { IntegrationDetail } from "@/components/settings/integrations/IntegrationDetail";
import { IntegrationsOverview } from "@/components/settings/integrations/IntegrationsOverview";
import { findIntegration, integrationPath, isIntegrationOffered } from "@/config/integrations";
import { useIntegrationStates } from "@/hooks/useIntegrationStates";
import { useMyAccess } from "@/hooks/useMyAccess";
import type { TenantSettings } from "@/types/tenantSettings";

interface IntegrationsTabProps {
  // URL segment under /settings/integrations, when one is open.
  providerId?: string;
  settings?: TenantSettings;
}

/** The integrations grid, or one integration when the URL names it. */
export function IntegrationsTab({ providerId, settings }: IntegrationsTabProps) {
  const states = useIntegrationStates(settings);
  const { integrations: enabled } = useMyAccess();
  if (!providerId) return <IntegrationsOverview states={states} logoUrl={settings?.logo_url} enabled={enabled} />;

  const integration = findIntegration(providerId);
  if (!integration || !isIntegrationOffered(integration, enabled)) return <Navigate to={integrationPath()} replace />;
  return <IntegrationDetail integration={integration} state={states[integration.id]} settings={settings} />;
}
