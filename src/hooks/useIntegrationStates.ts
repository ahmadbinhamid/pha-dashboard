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
import type { IntegrationId } from "@/config/integrations";
import type { IntegrationState } from "@/types/integration";
import type { TenantSettings } from "@/types/tenantSettings";

/** Every integration's overview state; keys are shared with detail panels. */
export function useIntegrationStates(settings: TenantSettings | undefined): Record<IntegrationId, IntegrationState> {
  const { data: channelsRes, isSuccess: channelsLoaded } = useQuery({ queryKey: ["channels"], queryFn: getChannels });
  const { data: mappingsRes } = useQuery({ queryKey: ["category-mappings"], queryFn: getCategoryMappingOverview });
  const { data: smtpRes } = useQuery({ queryKey: ["smtp-status"], queryFn: getSmtpStatus });
  const { data: mailjetRes } = useQuery({ queryKey: MAILJET_STATUS_QUERY_KEY, queryFn: getMailjetStatus });
  const { data: domainsRes } = useQuery({ queryKey: ["domains"], queryFn: getDomains });
  const { data: shippingRes } = useQuery({ queryKey: SHIPPING_SETTINGS_QUERY_KEY, queryFn: getShippingSettings });

  const channel = (key: string) => channelState(channelsRes?.data?.find((c) => c.key === key), channelsLoaded);

  return {
    ebay: channel("ebay"),
    google: channel("google"),
    meta: channel("meta"),
    "channel-categories": categoryMappingState(mappingsRes?.data),
    stripe: stripeState(settings),
    email: emailState(smtpRes?.data),
    mailjet: mailjetState(mailjetRes?.data),
    transdirect: transdirectState(shippingRes?.data),
    domains: domainsState(domainsRes?.data),
    "payment-links": paymentLinksState(settings),
  };
}
