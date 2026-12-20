import { useSearchParams } from "react-router-dom";
import { PageTabBar } from "@/components/shared/PageTabBar";
import { StickyHeaderPage } from "@/components/layouts/StickyHeaderPage";
import { Tabs, TabsContent } from "@/components/ui/Tabs";
import { AutomationsPanel } from "@/components/campaigns/AutomationsPanel";
import { CampaignAnalyticsSection } from "@/components/campaigns/CampaignAnalyticsSection";
import { CampaignDeliveryNotice } from "@/components/campaigns/CampaignDeliveryNotice";
import { CampaignsPanel } from "@/components/campaigns/CampaignsPanel";
import { ContactsPanel } from "@/components/campaigns/ContactsPanel";
import { FeedbackPanel } from "@/components/campaigns/FeedbackPanel";
import { FollowUpsPanel } from "@/components/campaigns/FollowUpsPanel";
import { CAMPAIGNS_TABS, CAMPAIGNS_TAB_LABEL, CAMPAIGNS_TAB_PERMISSION } from "@/config/campaigns";
import { useMyAccess } from "@/hooks/useMyAccess";
import type { CampaignsTab } from "@/types/campaign";

export default function CampaignsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { can } = useMyAccess();
  const allowed = CAMPAIGNS_TABS.filter((id) => can(CAMPAIGNS_TAB_PERMISSION[id]));
  const param = searchParams.get("tab") as CampaignsTab | null;
  const tab: CampaignsTab | undefined = param && allowed.includes(param) ? param : allowed[0];

  const tabs = allowed.map((id) => ({ id, label: CAMPAIGNS_TAB_LABEL[id] }));

  // RequirePermission guards the route; this covers access changing mid-visit.
  if (!tab) return null;

  const setTab = (next: string) =>
    setSearchParams(
      (prev) => {
        const params = new URLSearchParams(prev);
        params.set("tab", next);
        return params;
      },
      { replace: true },
    );

  return (
    <StickyHeaderPage
      title="Campaigns"
      description="Email newsletters and promotions to your website subscribers, imported contacts and opted-in customers."
      below={<PageTabBar tabs={tabs} activeId={tab} onSelect={setTab} ariaLabel="Campaign sections" />}
    >
      <Tabs value={tab} onValueChange={setTab}>
        <TabsContent value="campaigns" className="space-y-4">
          <CampaignDeliveryNotice />
          <CampaignAnalyticsSection />
          <CampaignsPanel />
        </TabsContent>
        <TabsContent value="automations">
          <AutomationsPanel />
        </TabsContent>
        <TabsContent value="follow-ups">
          <FollowUpsPanel />
        </TabsContent>
        <TabsContent value="feedback">
          <FeedbackPanel />
        </TabsContent>
        <TabsContent value="contacts">
          <ContactsPanel />
        </TabsContent>
      </Tabs>
    </StickyHeaderPage>
  );
}
