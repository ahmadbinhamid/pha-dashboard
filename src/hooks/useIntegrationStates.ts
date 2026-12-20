import { useQuery } from "@tanstack/react-query";
import { getCategoryMappingOverview } from "@/lib/api/categoryMappings";
import { getChannels } from "@/lib/api/channels";
import { getDomains } from "@/lib/api/domains";
import { SHIPPING_SETTINGS_QUERY_KEY, getShippingSettings } from "@/lib/api/shipping";
import { getSmtpStatus } from "@/lib/api/tenantSettings";
import { MAILJET_STATUS_QUERY_KEY, getMailjetStatus } from "@/lib/api/mailjet";
import {
  categoryMappingState,
  channelState,
  domainsState,
  emailState,
  mailjetState,
  paymentLinksState,
  stripeState,
  transdirectState,
} from "@/lib/integrations/integrationStatus";
import { PERMISSIONS } from "@/config/permissions";
import { useMyAccess } from "@/hooks/useMyAccess";
import type { IntegrationId } from "@/config/integrations";
import type { IntegrationState } from "@/types/integration";
import type { TenantSettings } from "@/types/tenantSettings";

const UNKNOWN: IntegrationState = { status: "unknown" };

/** Every integration's overview state; keys are shared with detail panels. */
export function useIntegrationStates(settings: TenantSettings | undefined): Record<IntegrationId, IntegrationState> {
  const { can } = useMyAccess();
  const channels = useQuery({ queryKey: ["channels"], queryFn: getChannels });
  const mappings = useQuery({ queryKey: ["category-mappings"], queryFn: getCategoryMappingOverview });
  const smtp = useQuery({ queryKey: ["smtp-status"], queryFn: getSmtpStatus });
  const mailjet = useQuery({ queryKey: MAILJET_STATUS_QUERY_KEY, queryFn: getMailjetStatus });
  const domains = useQuery({ queryKey: ["domains"], queryFn: getDomains });
  const shipping = useQuery({
    queryKey: SHIPPING_SETTINGS_QUERY_KEY,
    queryFn: getShippingSettings,
    enabled: can(PERMISSIONS.shipping.view),
  });

  // A failed first load has no data, which would read as loading forever.
  const settled = (query: { isLoadingError: boolean }, state: IntegrationState) => (query.isLoadingError ? UNKNOWN : state);
  const channel = (key: string) =>
    settled(channels, channelState(channels.data?.data?.find((c) => c.key === key), !!channels.data));

  return {
    ebay: channel("ebay"),
    google: channel("google"),
    meta: channel("meta"),
    "channel-categories": settled(mappings, categoryMappingState(mappings.data?.data)),
    stripe: stripeState(settings),
    email: settled(smtp, emailState(smtp.data?.data)),
    mailjet: settled(mailjet, mailjetState(mailjet.data?.data)),
    transdirect: settled(shipping, transdirectState(shipping.data?.data)),
    domains: settled(domains, domainsState(domains.data?.data)),
    "payment-links": paymentLinksState(settings),
  };
}
