import {
  Bell,
  Blocks,
  CreditCard,
  Globe,
  Palette,
  Receipt,
  Shield,
  ShieldCheck,
  Store,
  Truck,
  Users,
  Warehouse,
} from "lucide-react";
import { PERMISSIONS, type Permission } from "@/config/permissions";

// Settings tabs; `available: false` shows ComingSoonPanel instead of controls.

export type SettingsTabId =
  | "appearance"
  | "store"
  | "integrations"
  | "users"
  | "roles"
  | "taxes"
  | "notifications"
  | "billing";

export type SettingsTab = {
  id: SettingsTabId;
  label: string;
  icon: (props: React.SVGProps<SVGSVGElement>) => React.ReactNode;
  available: boolean;
  // Needed to see the tab at all; omitted means everyone sees it.
  permission?: Permission;
  /** Shown by <ComingSoonPanel> — what this tab will do once it's built. */
  summary?: string;
  planned?: string[];
};

export const SETTINGS_TABS: SettingsTab[] = [
  { id: "appearance", label: "Appearance", icon: (p) => <Palette {...p} />, available: true },
  {
    id: "store",
    label: "Store",
    icon: (p) => <Store {...p} />,
    available: true,
    permission: PERMISSIONS.settings.view,
  },
  {
    id: "integrations",
    label: "Integrations",
    icon: (p) => <Blocks {...p} />,
    available: true,
    permission: PERMISSIONS.integrations.view,
  },
  {
    id: "users",
    label: "Team members",
    icon: (p) => <Users {...p} />,
    available: true,
    permission: PERMISSIONS.users.view,
  },
  {
    id: "roles",
    label: "Roles & permissions",
    icon: (p) => <Shield {...p} />,
    available: true,
    permission: PERMISSIONS.roles.view,
  },
  {
    id: "taxes",
    permission: PERMISSIONS.settings.view,
    label: "Taxes & shipping",
    icon: (p) => <Truck {...p} />,
    available: false,
    summary: "Tax rates and freight rules. GST is currently fixed at the AU rate and applied to every order.",
    planned: [
      "Multiple tax rates, and tax-exempt customers",
      "Freight rules by weight, destination and carrier",
      "Free-shipping thresholds per sales channel",
    ],
  },
  {
    // Personal preferences, so no permission: everyone can quiet their own.
    id: "notifications",
    label: "Notifications",
    icon: (p) => <Bell {...p} />,
    available: true,
  },
  {
    id: "billing",
    permission: PERMISSIONS.settings.view,
    label: "Billing & plan",
    icon: (p) => <CreditCard {...p} />,
    available: false,
    summary: "Your subscription, invoices and usage limits. Billing isn't handled in-app yet.",
    planned: ["Current plan and usage against its limits", "Payment method and billing contact", "Downloadable past invoices"],
  },
];

export const DEFAULT_SETTINGS_TAB: SettingsTabId = "store";

/** Tabs the user may open, given useMyAccess().can. */
export function visibleSettingsTabs(can: (permission: Permission) => boolean): SettingsTab[] {
  return SETTINGS_TABS.filter((tab) => !tab.permission || can(tab.permission));
}

export function findSettingsTab(id: string | undefined): SettingsTab | undefined {
  return SETTINGS_TABS.find((t) => t.id === id);
}

// ── Store sub-sections ──

export type StoreSectionId = "general" | "warehouses" | "regional" | "invoices" | "policies";

export type StoreSection = {
  id: StoreSectionId;
  label: string;
  icon: (props: React.SVGProps<SVGSVGElement>) => React.ReactNode;
  available: boolean;
  summary?: string;
  planned?: string[];
};

export const STORE_SECTIONS: StoreSection[] = [
  { id: "general", label: "General & legal", icon: (p) => <Store {...p} />, available: true },
  { id: "warehouses", label: "Warehouses", icon: (p) => <Warehouse {...p} />, available: true },
  {
    id: "regional",
    label: "Currency & region",
    icon: (p) => <Globe {...p} />,
    available: false,
    summary: "Currency, locale and timezone. Everything is currently fixed to AUD and Australian formatting.",
    planned: [
      "Sell and report in more than one currency",
      "Per-store timezone for cut-off times and reports",
      "Date, number and address formatting by locale",
    ],
  },
  { id: "invoices", label: "Invoices & dockets", icon: (p) => <Receipt {...p} />, available: true },
  { id: "policies", label: "Fitment & warranty", icon: (p) => <ShieldCheck {...p} />, available: true },
];

export const DEFAULT_STORE_SECTION: StoreSectionId = "general";

export function findStoreSection(id: string | undefined): StoreSection | undefined {
  return STORE_SECTIONS.find((s) => s.id === id);
}

// ── Side menu ──

// A menu entry: a whole tab, or one Store sub-section.
export interface SettingsNavItem {
  tab: SettingsTabId;
  section?: StoreSectionId;
}

export interface SettingsNavGroup {
  label: string;
  items: SettingsNavItem[];
}

export const SETTINGS_NAV: SettingsNavGroup[] = [
  {
    label: "Store",
    items: [
      { tab: "store", section: "general" },
      { tab: "store", section: "warehouses" },
      { tab: "store", section: "invoices" },
      { tab: "store", section: "policies" },
      { tab: "store", section: "regional" },
      { tab: "taxes" },
    ],
  },
  { label: "Brand", items: [{ tab: "appearance" }] },
  { label: "Team", items: [{ tab: "users" }, { tab: "roles" }] },
  { label: "Connections", items: [{ tab: "integrations" }] },
  { label: "Account", items: [{ tab: "notifications" }, { tab: "billing" }] },
];

/** Label, icon and readiness of a menu entry, from its tab or section. */
export function settingsNavMeta({ tab, section }: SettingsNavItem) {
  const source = section ? findStoreSection(section) : findSettingsTab(tab);
  return { label: source?.label ?? tab, icon: source?.icon, available: source?.available ?? false };
}

export const settingsNavPath = ({ tab, section }: SettingsNavItem) =>
  section ? `/settings/${tab}/${section}` : `/settings/${tab}`;
