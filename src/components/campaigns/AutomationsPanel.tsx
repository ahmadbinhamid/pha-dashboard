import { useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AutomationCard } from "@/components/campaigns/AutomationCard";
import { SkeletonText } from "@/components/ui/Skeleton";
import { AUTOMATIONS_BASE_PATH } from "@/config/automations";
import { PERMISSIONS } from "@/config/permissions";
import { useToast } from "@/context";
import { useMyAccess } from "@/hooks/useMyAccess";
import { AUTOMATIONS_QUERY_KEY, getAutomations, setAutomationEnabled } from "@/lib/api/automations";
import type { AutomationKind } from "@/types/automation";

export function AutomationsPanel() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { can } = useMyAccess();
  const { data, isLoading } = useQuery({ queryKey: AUTOMATIONS_QUERY_KEY, queryFn: getAutomations });
  const automations = data?.data ?? [];

  const toggle = useMutation({
    mutationFn: ({ kind, enabled }: { kind: AutomationKind; enabled: boolean }) => setAutomationEnabled(kind, enabled),
    onSuccess: (res) => {
      void queryClient.invalidateQueries({ queryKey: AUTOMATIONS_QUERY_KEY });
      toast({ title: res.data.enabled ? "Automation switched on" : "Automation paused", tone: "success" });
    },
    onError: (err: Error) => toast({ title: "Couldn't change it", description: err.message, tone: "danger" }),
  });

  if (isLoading) return <SkeletonText lines={5} />;

  return (
    <div className="space-y-4">
      <p className="max-w-2xl text-sm text-fg/60">
        Emails that send themselves when something happens. Only subscribed contacts are emailed, and each person gets each email once per
        occasion. Set one up, check the preview, then switch it on.
      </p>
      <div className="space-y-3">
        {automations.map((a) => (
          <AutomationCard
            key={a.kind}
            automation={a}
            canToggle={can(PERMISSIONS.automations.send)}
            toggling={toggle.isPending && toggle.variables?.kind === a.kind}
            onToggle={(enabled) => toggle.mutate({ kind: a.kind, enabled })}
            onEdit={() => navigate(`${AUTOMATIONS_BASE_PATH}/${a.kind}`)}
          />
        ))}
      </div>
    </div>
  );
}
