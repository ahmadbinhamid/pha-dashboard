import { CreditCard, FolderTree, Globe, Link2, Mail, Send, Truck } from "lucide-react";
import { EbayLogo, GoogleLogo } from "@/components/channels/channelLogos";
import { MetaLogo } from "@/components/channels/MetaLogo";
import { CHANNEL_COMING_SOON_LABEL, CHANNEL_NEEDS_ATTENTION_LABEL, CHANNEL_UNAVAILABLE_LABEL } from "@/config/channelConnect";
import { PERMISSIONS, type Permission } from "@/config/permissions";
import type { IntegrationGroupId, IntegrationStatus } from "@/types/integration";

// In config/ because the id is also the URL segment SettingsPage routes on.
export type IntegrationId =
  | "ebay"
  | "google"
  | "meta"
  | "channel-categories"
  | "stripe"
  | "email"
  | "mailjet"
  | "transdirect"
  | "domains"
  | "payment-links";

export type IntegrationDefinition = {
  id: IntegrationId;
  name: string;
  description: string;
  group: IntegrationGroupId;
  icon: (props: { className?: string }) => React.ReactNode;
  // Brand logos use the neutral chip, not the accent-tinted one.
  logoTile?: boolean;
  // What to have ready before setting it up, shown beside the form.
  needs?: string[];
  // Needed to save its form, when not integrations.update.
  permission?: Permission;
  // Needed to read its status, when not integrations.view.
  viewPermission?: Permission;
  // Platform registry key; unset means always offered (not registry-gated).
  registryKey?: string;
};

export const INTEGRATION_GROUPS: { id: IntegrationGroupId; label: string; description: string }[] = [
  { id: "channels", label: "Sales channels", description: "Marketplaces your listings are pushed to." },
  { id: "storefront", label: "Payments & domains", description: "How shoppers pay and where they find you." },
  { id: "operations", label: "Shipping & email", description: "Courier rates, and the order and marketing emails customers get." },
];

export const INTEGRATION_CATALOGUE: IntegrationDefinition[] = [
  {
    id: "ebay",
    registryKey: "ebay",
    name: "eBay",
    description: "Connect a seller account, push listings and keep stock in sync with your eBay store.",
    group: "channels",
    icon: (p) => <EbayLogo {...p} />,
    logoTile: true,
    needs: ["An eBay seller account", "Business policies set up in eBay", "Your warehouse address"],
  },
  {
    id: "google",
    registryKey: "google_merchant",
    name: "Google Shopping",
    description: "Send your catalogue to Google Merchant Center and configure feed defaults.",
    group: "channels",
    icon: (p) => <GoogleLogo {...p} />,
    logoTile: true,
    needs: ["A Google Merchant Center account", "A verified custom domain for your storefront"],
  },
  {
    id: "meta",
    registryKey: "meta",
    name: "Meta",
    description: "Sell on Facebook and Instagram Shops from a Meta catalog, with checkout on your storefront.",
    group: "channels",
    icon: (p) => <MetaLogo {...p} />,
    logoTile: true,
    needs: ["A Meta Business account with a catalog", "A verified custom domain for your storefront"],
  },
  {
    id: "channel-categories",
    name: "Channel categories",
    description: "Map your product categories to eBay, Google and Meta categories once, instead of per listing.",
    group: "channels",
    icon: (p) => <FolderTree {...p} />,
  },
  {
    id: "stripe",
    registryKey: "stripe",
    name: "Stripe payments",
    description: "Your own Stripe keys, used for checkout, payment links and refunds.",
    group: "storefront",
    icon: (p) => <CreditCard {...p} />,
    needs: ["A Stripe account", "Its secret and publishable keys, under Developers → API keys"],
  },
  {
    id: "domains",
    name: "Custom domains",
    description: "Point your own domain at the storefront, and verify it for customer-facing links.",
    group: "storefront",
    icon: (p) => <Globe {...p} />,
    logoTile: true,
    needs: ["A domain you own", "Access to its DNS settings, to add one TXT record"],
  },
  {
    id: "payment-links",
    name: "Payment link domain",
    description: "Which domain customer-facing payment links are issued on.",
    group: "storefront",
    icon: (p) => <Link2 {...p} />,
  },
  {
    id: "transdirect",
    name: "Transdirect shipping",
    description: "Live courier rates by postcode for products set to calculated shipping.",
    group: "operations",
    icon: (p) => <Truck {...p} />,
    needs: ["A Transdirect account", "Its API key, from the members area → API modules", "The postcode you ship from"],
    viewPermission: PERMISSIONS.shipping.view,
    permission: PERMISSIONS.shipping.update,
  },
  {
    id: "email",
    name: "Transactional email",
    description: "SMTP credentials for order confirmations, pickup notices and invoices.",
    group: "operations",
    icon: (p) => <Mail {...p} />,
    needs: ["Your mail provider's SMTP host and port", "A username and app password"],
  },
  {
    id: "mailjet",
    registryKey: "mailjet",
    name: "Mailjet email marketing",
    description: "Your own Mailjet account sends campaigns, follow-ups and popup codes, with opens, clicks and bounces tracked.",
    group: "operations",
    icon: (p) => <Send {...p} />,
    needs: [
      "A Mailjet account; the free plan is enough to start",
      "Its API key and secret key, under Account settings → API keys",
      "An address on your own domain to send from",
    ],
  },
];

export const INTEGRATION_STATUS_BADGE: Record<IntegrationStatus, { label: string; variant: "ok" | "warn" | "danger" | "muted" }> = {
  connected: { label: "Connected", variant: "ok" },
  default: { label: "Using default", variant: "muted" },
  incomplete: { label: "Incomplete", variant: "warn" },
  not_started: { label: "Not started", variant: "muted" },
  not_connected: { label: "Not connected", variant: "muted" },
  error: { label: CHANNEL_NEEDS_ATTENTION_LABEL, variant: "danger" },
  unavailable: { label: CHANNEL_UNAVAILABLE_LABEL, variant: "muted" },
  unknown: { label: "Couldn't check", variant: "warn" },
  coming_soon: { label: CHANNEL_COMING_SOON_LABEL, variant: "muted" },
  loading: { label: "Checking…", variant: "muted" },
};

/** Offered to this user; `enabled` undefined means not loaded yet. */
export function isIntegrationOffered(
  integration: IntegrationDefinition,
  enabled: string[] | undefined,
  can: (permission: Permission) => boolean,
): boolean {
  if (integration.viewPermission && !can(integration.viewPermission)) return false;
  return !integration.registryKey || !enabled || enabled.includes(integration.registryKey);
}

export function integrationPath(id?: IntegrationId): string {
  return id ? `/settings/integrations/${id}` : "/settings/integrations";
}
