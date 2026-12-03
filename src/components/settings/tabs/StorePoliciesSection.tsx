import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Can } from "@/components/auth/Can";
import { PERMISSIONS } from "@/config/permissions";
import { RichTextField } from "@/components/ui/RichTextField";
import { Skeleton } from "@/components/ui/Skeleton";
import { SettingsSection } from "@/components/settings/SettingsSection";
import { FormSaveActions } from "@/components/shared/FormSaveActions";
import { useToast } from "@/context";
import { PageHeaderActions } from "@/context/pageHeaderActions";
import { useDraft } from "@/hooks/useDraft";
import { updateTenantSettings } from "@/lib/api/tenantSettings";
import type { TenantSettings } from "@/types/tenantSettings";

type PolicyState = { warranty_text: string; legal_disclaimer_text: string };

function toState(settings: TenantSettings): PolicyState {
  return {
    warranty_text: settings.warranty_text ?? "",
    legal_disclaimer_text: settings.legal_disclaimer_text ?? "",
  };
}

export function StorePoliciesSection({ settings, loading }: { settings?: TenantSettings; loading?: boolean }) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { draft: form, setDraft: setForm, dirty, reset } = useDraft(settings, toState);

  const mutation = useMutation({
    mutationFn: updateTenantSettings,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["tenant-settings"] });
      toast({ title: "Policies saved", tone: "success" });
    },
    onError: (err: Error) => toast({ title: "Couldn't save policies", description: err.message, tone: "danger" }),
  });

  if (loading || !form) return <Skeleton className="h-96" />;

  return (
    <SettingsSection
      title="Fitment & Warranty Policies"
      description="Printed at the foot of every tax invoice, and shown to buyers before checkout."
    >
      <Can permission={PERMISSIONS.settings.update}>
        <PageHeaderActions>
          <FormSaveActions dirty={dirty} saving={mutation.isPending} onSave={() => form && mutation.mutate(form)} onDiscard={reset} saveLabel="Save policies" />
        </PageHeaderActions>
      </Can>
      <div className="space-y-5">
        {/* pdfkit draws parsed blocks, so colour and alignment never reach print. */}
        <RichTextField
          label="Warranty & Returns"
          hint="Bold, italic and bullet points appear on the invoice as written. Headings print as a bold line."
          value={form.warranty_text}
          onChange={(html) => setForm((f) => (f ? { ...f, warranty_text: html } : f))}
          placeholder="Returns are accepted within 30 days of purchase."
          minHeight="180px"
          disabled={mutation.isPending}
        />

        <RichTextField
          label="Legal Disclaimer"
          hint="Fitment liability and compatibility wording, printed on the invoice with its formatting."
          value={form.legal_disclaimer_text}
          onChange={(html) => setForm((f) => (f ? { ...f, legal_disclaimer_text: html } : f))}
          placeholder="Customers are responsible for confirming part compatibility before purchase."
          minHeight="180px"
          disabled={mutation.isPending}
        />
      </div>
    </SettingsSection>
  );
}
