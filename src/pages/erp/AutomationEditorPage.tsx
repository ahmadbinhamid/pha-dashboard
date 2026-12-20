import { Navigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { SkeletonText } from "@/components/ui/Skeleton";
import { StickyHeaderPage } from "@/components/layouts/StickyHeaderPage";
import { AutomationForm } from "@/components/campaigns/AutomationForm";
import { AUTOMATION_KINDS } from "@/config/automations";
import { CAMPAIGNS_BASE_PATH } from "@/config/campaigns";
import { PERMISSIONS } from "@/config/permissions";
import { useToast } from "@/context";
import { useMyAccess } from "@/hooks/useMyAccess";
import { AUTOMATIONS_QUERY_KEY, automationQueryKey, getAutomation, setAutomationEnabled, updateAutomation } from "@/lib/api/automations";
import type { AutomationFormValues } from "@/lib/validation/automation";
import type { AutomationKind } from "@/types/automation";

const AUTOMATIONS_TAB = `${CAMPAIGNS_BASE_PATH}?tab=automations`;

const isKind = (k: string | undefined): k is AutomationKind => !!k && k in AUTOMATION_KINDS;

// Serves /campaigns/automations/:kind.
export default function AutomationEditorPage() {
  const { kind: param } = useParams<{ kind: string }>();
  const valid = isKind(param);
  const kind = (valid ? param : "welcome") as AutomationKind;
  const meta = AUTOMATION_KINDS[kind];
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { can } = useMyAccess();
  const { data, isLoading } = useQuery({ queryKey: automationQueryKey(kind), queryFn: () => getAutomation(kind), enabled: valid });
  const automation = data?.data ?? null;
  const invalidate = () => queryClient.invalidateQueries({ queryKey: AUTOMATIONS_QUERY_KEY });

  const save = useMutation({
    mutationFn: (v: AutomationFormValues) => updateAutomation(kind, v),
    onSuccess: () => {
      void invalidate();
      toast({ title: automation?.enabled ? "Automation saved" : "Saved. Switch it on when you're ready.", tone: "success" });
    },
    onError: (err: Error) => toast({ title: "Couldn't save it", description: err.message, tone: "danger" }),
  });
  const toggle = useMutation({
    mutationFn: (enabled: boolean) => setAutomationEnabled(kind, enabled),
    onSuccess: (res) => {
      void invalidate();
      toast({ title: res.data.enabled ? "Switched on" : "Paused", tone: "success" });
    },
    onError: (err: Error) => toast({ title: "Couldn't change it", description: err.message, tone: "danger" }),
  });

  if (!valid) return <Navigate to={AUTOMATIONS_TAB} replace />;

  return (
    <StickyHeaderPage
      title={meta.label}
      description={meta.description}
      breadcrumb={[{ label: "Campaigns", href: CAMPAIGNS_BASE_PATH }, { label: "Automations", href: AUTOMATIONS_TAB }, { label: meta.label }]}
      badge={
        !automation ? null : automation.configured ? (
          <Badge variant={automation.enabled ? "ok" : "muted"}>{automation.enabled ? "On" : "Off"}</Badge>
        ) : (
          <Badge variant="warn">Not set up</Badge>
        )
      }
      actions={
        automation?.configured && can(PERMISSIONS.automations.send) ? (
          <Button variant="secondary" size="sm" disabled={toggle.isPending} onClick={() => toggle.mutate(!automation.enabled)}>
            {automation.enabled ? "Pause" : "Switch on"}
          </Button>
        ) : null
      }
    >
      {isLoading || !automation ? (
        <SkeletonText lines={10} />
      ) : (
        <AutomationForm
          automation={automation}
          canEdit={can(PERMISSIONS.automations.update)}
          saving={save.isPending}
          onSubmit={(v) => save.mutate(v)}
        />
      )}
    </StickyHeaderPage>
  );
}
