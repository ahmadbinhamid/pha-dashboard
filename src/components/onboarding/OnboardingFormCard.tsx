import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Info } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { CardContent, CardHeader } from "@/components/ui/Card";
import { InlineNotice } from "@/components/ui/InlineNotice";
import { OnboardingBusinessFields } from "@/components/onboarding/OnboardingBusinessFields";
import { RegistryChecklist } from "@/components/onboarding/RegistryChecklist";
import { useToast } from "@/context";
import { saveOnboardingDraft, submitOnboarding } from "@/lib/api/onboarding";
import { onboardingFormSchema, type OnboardingFormValues } from "@/lib/validation/onboarding";
import type { OnboardingForm, OnboardingPayload } from "@/types/onboarding";

interface OnboardingFormCardProps {
  token: string;
  form: OnboardingForm;
  queryKey: readonly unknown[];
}

function initialValues({ business, contact_name, email, requested_modules, requested_integrations }: OnboardingForm): OnboardingFormValues {
  return {
    business_name: business.business_name ?? "",
    contact_name: business.contact_name ?? contact_name,
    email: business.email ?? email,
    phone: business.phone ?? "",
    address: business.address ?? "",
    employee_count: business.employee_count ? String(business.employee_count) : "",
    notes: business.notes ?? "",
    requested_modules,
    requested_integrations,
  };
}

// Blank text is sent as null so a draft can clear a field it had filled.
function toPayload(values: OnboardingFormValues): OnboardingPayload {
  const text = (v: string) => (v.trim() ? v.trim() : null);
  const count = Number(values.employee_count);
  return {
    business: {
      business_name: text(values.business_name),
      contact_name: text(values.contact_name),
      email: text(values.email),
      phone: text(values.phone),
      address: text(values.address),
      employee_count: values.employee_count.trim() && Number.isInteger(count) ? count : null,
      notes: text(values.notes),
    },
    requested_modules: values.requested_modules,
    requested_integrations: values.requested_integrations,
  };
}

/** The editable onboarding form: business details and feature requests. */
export function OnboardingFormCard({ token, form, queryKey }: OnboardingFormCardProps) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const {
    register,
    handleSubmit,
    getValues,
    setValue,
    watch,
    formState: { errors },
  } = useForm<OnboardingFormValues>({
    resolver: zodResolver(onboardingFormSchema),
    defaultValues: initialValues(form),
  });
  const modules = watch("requested_modules");
  const integrations = watch("requested_integrations");

  const onSaved = (res: { data: OnboardingForm }) => queryClient.setQueryData(queryKey, res);
  const onFailed = (title: string) => (err: Error) => toast({ title, description: err.message, tone: "danger" });

  const draft = useMutation({
    mutationFn: () => saveOnboardingDraft(token, toPayload(getValues())),
    onSuccess: (res) => {
      onSaved(res);
      toast({ title: "Progress saved", description: "Use the same link to come back to it.", tone: "success" });
    },
    onError: onFailed("Couldn't save your progress"),
  });

  const submit = useMutation({
    mutationFn: (values: OnboardingFormValues) => submitOnboarding(token, toPayload(values)),
    onSuccess: onSaved,
    onError: (err: Error & { status?: number }) => {
      // Sent from another tab: reload so the page flips to read-only.
      if (err.status === 409) void queryClient.invalidateQueries({ queryKey });
      onFailed("Couldn't submit your application")(err);
    },
  });

  const busy = draft.isPending || submit.isPending;
  const pick = (field: "requested_modules" | "requested_integrations") => (next: string[]) =>
    setValue(field, next, { shouldDirty: true, shouldValidate: field === "requested_modules" && submit.isError });

  return (
    <form onSubmit={handleSubmit((values) => submit.mutate(values))} noValidate>
      <CardHeader
        title={`Welcome, ${form.contact_name}`}
        description="Tell us about your business and the features you need. It takes about five minutes."
      />
      <CardContent className="space-y-6">
        <section className="space-y-3" aria-labelledby="onboarding-business">
          <h2 id="onboarding-business" className="text-sm font-semibold text-fg">
            Business information
          </h2>
          <OnboardingBusinessFields register={register} errors={errors} disabled={busy} />
        </section>

        <section className="space-y-3" aria-labelledby="onboarding-modules">
          <div>
            <h2 id="onboarding-modules" className="text-sm font-semibold text-fg">
              Modules
            </h2>
            <p className="mt-0.5 text-xs text-fg/55">The parts of Parts Manager your team will use.</p>
          </div>
          <RegistryChecklist
            options={form.modules}
            selected={modules}
            onChange={pick("requested_modules")}
            disabled={busy}
            error={errors.requested_modules?.message}
          />
        </section>

        {form.integrations.length ? (
          <section className="space-y-3" aria-labelledby="onboarding-integrations">
            <div>
              <h2 id="onboarding-integrations" className="text-sm font-semibold text-fg">
                Integrations
              </h2>
              <p className="mt-0.5 text-xs text-fg/55">Services you'd like to connect. You add your own accounts later.</p>
            </div>
            <RegistryChecklist
              options={form.integrations}
              selected={integrations}
              onChange={pick("requested_integrations")}
              disabled={busy}
            />
          </section>
        ) : null}

        <InlineNotice variant="info" icon={Info}>
          Your choices are a request. The Parts Manager team reviews them before setting up your account, and nothing is
          switched on automatically.
        </InlineNotice>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" onClick={() => draft.mutate()} disabled={busy}>
            {draft.isPending ? "Saving…" : "Save progress"}
          </Button>
          <Button type="submit" disabled={busy}>
            {submit.isPending ? "Submitting…" : "Submit application"}
          </Button>
        </div>
      </CardContent>
    </form>
  );
}
