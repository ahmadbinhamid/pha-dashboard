import { ComingSoonPanel } from "@/components/settings/ComingSoonPanel";
import { StoreGeneralSection } from "@/components/settings/tabs/StoreGeneralSection";
import { StoreInvoicesSection } from "@/components/settings/tabs/StoreInvoicesSection";
import { StorePoliciesSection } from "@/components/settings/tabs/StorePoliciesSection";
import { StoreWarehousesSection } from "@/components/settings/tabs/StoreWarehousesSection";
import { findStoreSection, type StoreSectionId } from "@/config/settingsTabs";
import type { TenantSettings } from "@/types/tenantSettings";

interface StoreSettingsTabProps {
  // From the URL (/settings/store/:section), picked in the side menu.
  sectionId: StoreSectionId;
  settings?: TenantSettings;
  loading?: boolean;
}

/** The Store sub-section the side menu points at. */
export function StoreSettingsTab({ sectionId, settings, loading }: StoreSettingsTabProps) {
  const section = findStoreSection(sectionId);

  if (sectionId === "general") return <StoreGeneralSection settings={settings} loading={loading} />;
  if (sectionId === "warehouses") return <StoreWarehousesSection />;
  if (sectionId === "invoices") return <StoreInvoicesSection settings={settings} loading={loading} />;
  if (sectionId === "policies") return <StorePoliciesSection settings={settings} loading={loading} />;
  return <ComingSoonPanel title={section?.label ?? "Coming soon"} summary={section?.summary} planned={section?.planned} />;
}
