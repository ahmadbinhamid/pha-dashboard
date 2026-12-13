import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Megaphone } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { StickyHeaderPage } from "@/components/layouts/StickyHeaderPage";
import { SkeletonText } from "@/components/ui/Skeleton";
import { NotFoundState } from "@/components/shared/NotFoundState";
import { CampaignForm } from "@/components/campaigns/CampaignForm";
import { CampaignPerformanceCard } from "@/components/campaigns/CampaignPerformanceCard";
import { CampaignLinkClicksCard } from "@/components/campaigns/CampaignLinkClicksCard";
import { CampaignRunsTable } from "@/components/campaigns/CampaignRunsTable";
import { CampaignSendCard } from "@/components/campaigns/CampaignSendCard";
import { CampaignStatusBadge } from "@/components/campaigns/CampaignStatusBadge";
import { CAMPAIGNS_BASE_PATH, LIVE_RUN_REFETCH_MS } from "@/config/campaigns";
import { PERMISSIONS } from "@/config/permissions";
import { useToast } from "@/context";
import { useMyAccess } from "@/hooks/useMyAccess";
import { CAMPAIGNS_QUERY_KEY, campaignQueryKey, createCampaign, getCampaign, updateCampaign } from "@/lib/api/campaigns";
import { formValuesToPayload, isRunLive } from "@/lib/campaigns/campaignForm";
import type { CampaignFormValues } from "@/lib/validation/campaign";

// Serves /campaigns/new and /campaigns/:id.
export default function CampaignEditorPage() {
  const { id } = useParams<{ id: string }>();
  const isNew = !id;
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { can } = useMyAccess();
  const [dirty, setDirty] = useState(false);

  const { data, isLoading, isError } = useQuery({
    queryKey: campaignQueryKey(id ?? ""),
    queryFn: () => getCampaign(id!),
    enabled: !isNew,
    refetchInterval: (query) => (isRunLive(query.state.data?.data?.runs[0]) ? LIVE_RUN_REFETCH_MS : false),
  });
  const campaign = data?.data ?? null;
  const locked = campaign?.status === "sent" || campaign?.status === "sending";
  const canEdit = can(isNew ? PERMISSIONS.campaigns.create : PERMISSIONS.campaigns.update) && !locked;

  const mutation = useMutation({
    mutationFn: (values: CampaignFormValues) =>
      isNew ? createCampaign(formValuesToPayload(values)) : updateCampaign(id!, formValuesToPayload(values)),
    onSuccess: (res) => {
      void queryClient.invalidateQueries({ queryKey: CAMPAIGNS_QUERY_KEY });
      toast({ title: isNew ? "Campaign created" : "Campaign saved", tone: "success" });
      if (isNew) navigate(`${CAMPAIGNS_BASE_PATH}/${res.data._id}`, { replace: true });
    },
    onError: (err: Error) => toast({ title: "Couldn't save the campaign", description: err.message, tone: "danger" }),
  });

  const title = isNew ? "New campaign" : (campaign?.name ?? "Campaign");

  return (
    <StickyHeaderPage
      title={title}
      description={isNew ? "Fill in the steps below, then create it. Nothing goes out until you send it." : undefined}
      breadcrumb={[{ label: "Campaigns", href: CAMPAIGNS_BASE_PATH }, { label: title }]}
      badge={campaign ? <CampaignStatusBadge status={campaign.status} /> : null}
    >
      {!isNew && isLoading ? (
        <SkeletonText lines={10} />
      ) : !isNew && (isError || !campaign) ? (
        <NotFoundState icon={Megaphone} title="Campaign not found" backHref={CAMPAIGNS_BASE_PATH} backLabel="Back to campaigns" />
      ) : (
        <CampaignForm
          campaign={campaign}
          canEdit={canEdit}
          saving={mutation.isPending}
          onSubmit={(values) => mutation.mutate(values)}
          onCancel={() => navigate(CAMPAIGNS_BASE_PATH)}
          onDirtyChange={setDirty}
          aside={campaign ? <CampaignSendCard campaign={campaign} dirty={dirty} /> : null}
          footer={
            campaign ? (
              <div className="space-y-4">
                <CampaignPerformanceCard campaign={campaign} />
                <CampaignLinkClicksCard campaign={campaign} />
                <CampaignRunsTable runs={campaign.runs} />
              </div>
            ) : null
          }
        />
      )}
    </StickyHeaderPage>
  );
}
