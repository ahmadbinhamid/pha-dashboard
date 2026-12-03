import { SkeletonCard } from "@/components/ui/Skeleton";
import { ChannelConnectCard } from "@/components/channels/ChannelConnectCard";
import { CategoryMappingsPanel } from "@/components/category-mappings/CategoryMappingsPanel";
import { DomainsPanel } from "@/components/domains/DomainsPanel";
import { TransdirectSettingsCard } from "@/components/shipping-settings/TransdirectSettingsCard";
import { IntegrationDetailHeader } from "@/components/settings/integrations/IntegrationDetailHeader";
import { IntegrationSetupGuide } from "@/components/settings/integrations/IntegrationSetupGuide";
import { PaymentDomainForm } from "@/components/tenant-settings/PaymentDomainForm";
import { SmtpSettingsCard } from "@/components/tenant-settings/SmtpSettingsCard";
import { StripeKeysCard } from "@/components/tenant-settings/StripeKeysCard";
import type { IntegrationDefinition } from "@/config/integrations";
import type { IntegrationState } from "@/types/integration";
import type { TenantSettings } from "@/types/tenantSettings";

interface IntegrationDetailProps {
  integration: IntegrationDefinition;
  state: IntegrationState;
  settings?: TenantSettings;
}

function IntegrationBody({ integration, settings }: Pick<IntegrationDetailProps, "integration" | "settings">) {
  switch (integration.id) {
    case "ebay":
    case "google":
    case "meta":
      return <ChannelConnectCard platform={integration.id} />;
    case "channel-categories":
      return <CategoryMappingsPanel />;
    case "stripe":
      return <StripeKeysCard />;
    case "email":
      return <SmtpSettingsCard />;
    case "transdirect":
      return <TransdirectSettingsCard />;
    case "domains":
      return <DomainsPanel />;
    case "payment-links":
      return settings ? <PaymentDomainForm settings={settings} /> : <SkeletonCard />;
  }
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
