import { useQuery } from "@tanstack/react-query";
import { PageTabBar, type PageTabItem } from "@/components/shared/PageTabBar";
import { STOREFRONT_TABS, STOREFRONT_TAB_LABEL } from "@/config/storefront";
import { DISCOUNTS_QUERY_KEY, getDiscounts } from "@/lib/api/discounts";
import { toPromotedSale } from "@/lib/storefront/salePricing";
import type { StorefrontSettings, StorefrontTab } from "@/types/storefront";

interface StorefrontTabBarProps {
  settings: StorefrontSettings | undefined;
  active: StorefrontTab;
  onSelect: (tab: StorefrontTab) => void;
  // Hidden for members without discounts.view.
  showDiscounts: boolean;
}

const onOff = (on: boolean) => ({ status: on ? "ok" : "muted", hint: on ? "On" : "Off" }) as const;

/** Storefront sections, each tab showing whether it's live on the site. */
export function StorefrontTabBar({ settings, active, onSelect, showDiscounts }: StorefrontTabBarProps) {
  const { data: discountsRes } = useQuery({ queryKey: DISCOUNTS_QUERY_KEY, queryFn: getDiscounts, enabled: showDiscounts });
  const liveDiscounts = (discountsRes?.data ?? []).filter((d) => d.status === "live").length;

  function details(tab: StorefrontTab): Partial<PageTabItem<StorefrontTab>> {
    if (!settings) return {};
    switch (tab) {
      case "hero": {
        const live = settings.hero_slides.filter((s) => s.active).length;
        return { count: live, hint: `${live} slides showing` };
      }
      case "announcement":
        return onOff(settings.announcement.enabled);
      case "popup":
        return onOff(settings.signup_popup.enabled);
      case "discounts":
        return { count: liveDiscounts, hint: `${liveDiscounts} live` };
      case "flash-sale": {
        const live = !!toPromotedSale(settings.flash_sale, settings.featured_discount);
        // Switched on but not live: its discount ended or isn't valid yet.
        if (!live && settings.flash_sale.active) return { status: "warn", hint: "On, but not live" };
        return onOff(live);
      }
    }
  }

  const tabs = STOREFRONT_TABS.filter((t) => t !== "discounts" || showDiscounts).map((id) => ({
    id,
    label: STOREFRONT_TAB_LABEL[id],
    ...details(id),
  }));

  return <PageTabBar tabs={tabs} activeId={active} onSelect={onSelect} ariaLabel="Storefront sections" />;
}
