import { isChannelComingSoon } from "@/lib/marketplace/channelRelease";
import { formatRelativeTime } from "@/utils/formatRelativeTime";
import type { CategoryMappingOverview } from "@/types/categoryMapping";
import type { ChannelSummary } from "@/types/channel";
import type { Domain } from "@/types/domain";
import type { IntegrationState } from "@/types/integration";
import type { ShippingSettings } from "@/types/shipping";
import type { SmtpStatus, TenantSettings } from "@/types/tenantSettings";

const LOADING: IntegrationState = { status: "loading" };

export function channelState(channel: ChannelSummary | undefined, loaded: boolean): IntegrationState {
  if (!loaded) return LOADING;
  if (!channel || isChannelComingSoon(channel)) return { status: "coming_soon" };
  if (!channel.available) return { status: "unavailable" };
  const { status, status_reason } = channel.connection;
  if (status_reason || status === "error" || status === "degraded") return { status: "error" };
  if (status === "pending") return { status: "incomplete", note: "Finish connecting" };
  if (status !== "connected") return { status: "not_connected" };
  const synced = formatRelativeTime(channel.last_synced_at);
  return { status: "connected", note: synced ? `Synced ${synced}` : undefined };
}

// Meta falls back to Google's mapping, so only platforms without one count.
export function categoryMappingState(overview: CategoryMappingOverview | undefined): IntegrationState {
  if (!overview) return LOADING;
  const total = overview.categories.length;
  if (!total) return { status: "not_connected", note: "No product categories yet" };
  const required = overview.platforms.filter((p) => !p.fallback_platform).map((p) => p.key);
  const mappedKeys = new Set(overview.mappings.map((m) => `${m.product_category_id}:${m.platform}`));
  const mapped = overview.categories.filter((c) => required.every((p) => mappedKeys.has(`${c._id}:${p}`))).length;
  const note = `${mapped} of ${total} categories mapped`;
  if (mapped === total) return { status: "connected", note };
  return { status: mapped ? "incomplete" : "not_connected", note };
}

export function stripeState(settings: TenantSettings | undefined): IntegrationState {
  if (!settings) return LOADING;
  const status = settings.stripe_connection_status;
  return { status: status === "connected" ? "connected" : status === "error" ? "error" : "not_connected" };
}

// Unset SMTP isn't broken: mail still goes out from the platform mailbox.
export function emailState(smtp: SmtpStatus | undefined): IntegrationState {
  if (!smtp) return LOADING;
  if (smtp.connection_status === "error") return { status: "error" };
  if (!smtp.connected) return { status: "default", note: "Sending from the platform mailbox" };
  return { status: "connected", note: smtp.from_email ?? smtp.user ?? undefined };
}

export function transdirectState(shipping: ShippingSettings | undefined): IntegrationState {
  if (!shipping) return LOADING;
  if (!shipping.transdirect_configured) return { status: "not_connected" };
  const from = [shipping.sender_suburb, shipping.sender_postcode].filter(Boolean).join(" ");
  return { status: "connected", note: from ? `Ships from ${from}` : undefined };
}

export function domainsState(domains: Domain[] | undefined): IntegrationState {
  if (!domains) return LOADING;
  const active = domains.filter((d) => d.status === "active");
  if (!active.length) return domains.length ? { status: "incomplete", note: "Waiting on verification" } : { status: "not_connected" };
  const primary = active.find((d) => d.is_default) ?? active[0];
  return { status: "connected", note: primary.hostname };
}

export function paymentLinksState(settings: TenantSettings | undefined): IntegrationState {
  if (!settings) return LOADING;
  if (settings.payment_domain_mode === "vendor_slug") return { status: "connected", note: "On your store domain" };
  return { status: "default", note: "On the platform domain" };
}
