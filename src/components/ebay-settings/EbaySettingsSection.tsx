import { useQuery } from "@tanstack/react-query";
import { SkeletonCard } from "@/components/ui/Skeleton";
import { EbaySettingsForm } from "@/components/ebay-settings/EbaySettingsForm";
import { getEbaySettings } from "@/lib/api/ebay";

/** eBay's listing defaults, below its connection card. */
export function EbaySettingsSection() {
  const { data, isLoading } = useQuery({ queryKey: ["ebay-settings"], queryFn: getEbaySettings });
  const settings = data?.data;
  return isLoading || !settings ? <SkeletonCard /> : <EbaySettingsForm settings={settings} />;
}
