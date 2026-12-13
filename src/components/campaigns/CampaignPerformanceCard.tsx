import { useMutation, useQueryClient } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader } from "@/components/ui/Card";
import { CampaignMetricTiles } from "@/components/campaigns/CampaignMetricTiles";
import { useToast } from "@/context";
import { campaignQueryKey, refreshCampaignStats } from "@/lib/api/campaigns";
import { isTrackedRun } from "@/lib/campaigns/campaignStats";
import type { CampaignDetail } from "@/types/campaign";

/** Every send of one campaign added up, refreshable from Mailjet. */
export function CampaignPerformanceCard({ campaign }: { campaign: CampaignDetail }) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const refresh = useMutation({
    mutationFn: () => refreshCampaignStats(campaign._id),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: campaignQueryKey(campaign._id) }),
    onError: (err: Error) => toast({ title: "Couldn't refresh stats", description: err.message, tone: "danger" }),
  });

  if (!campaign.runs.length) return null;
  const tracked = campaign.runs.some(isTrackedRun);

  return (
    <Card>
      <CardHeader
        title="Performance"
        description={
          tracked
            ? "Opens, clicks and bounces arrive from Mailjet as they happen. Apple Mail can count opens it prefetches."
            : "Sent through your SMTP mailbox, so sends, failures and link clicks are known, but not opens."
        }
        right={
          tracked ? (
            <Button type="button" variant="secondary" size="sm" disabled={refresh.isPending} onClick={() => refresh.mutate()}>
              <RefreshCw className="h-4 w-4" />
              Refresh
            </Button>
          ) : null
        }
      />
      <CardContent>
        <CampaignMetricTiles totals={campaign.stats} />
      </CardContent>
    </Card>
  );
}
