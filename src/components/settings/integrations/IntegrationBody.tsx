import { SkeletonCard } from "@/components/ui/Skeleton";
import { ChannelConnectCard } from "@/components/channels/ChannelConnectCard";
import { CategoryMappingsPanel } from "@/components/category-mappings/CategoryMappingsPanel";
import { DomainsPanel } from "@/components/domains/DomainsPanel";
import { TransdirectSettingsCard } from "@/components/shipping-settings/TransdirectSettingsCard";
import { PaymentDomainForm } from "@/components/tenant-settings/PaymentDomainForm";
import { MailjetSenderCard } from "@/components/tenant-settings/MailjetSenderCard";
import { MailjetSettingsCard } from "@/components/tenant-settings/MailjetSettingsCard";
import { SmtpSettingsCard } from "@/components/tenant-settings/SmtpSettingsCard";
import { StripeKeysCard } from "@/components/tenant-settings/StripeKeysCard";
import type { IntegrationDefinition } from "@/config/integrations";
import type { TenantSettings } from "@/types/tenantSettings";

interface IntegrationBodyProps {
  integration: IntegrationDefinition;
  settings?: TenantSettings;
}

export function IntegrationBody({ integration, settings }: IntegrationBodyProps) {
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
    case "mailjet":
      return (
        <div className="space-y-6">
          <MailjetSettingsCard />
          <MailjetSenderCard />
        </div>
      );
    case "transdirect":
      return <TransdirectSettingsCard />;
    case "domains":
      return <DomainsPanel />;
    case "payment-links":
      return settings ? <PaymentDomainForm settings={settings} /> : <SkeletonCard />;
  }
}
