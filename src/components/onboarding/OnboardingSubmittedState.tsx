import { CheckCircle2 } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { CardContent, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { ONBOARDING_STATUS_LABEL } from "@/config/onboarding";
import type { OnboardingForm } from "@/types/onboarding";
import { formatDateTimeLabel } from "@/utils/dateTime";

const namesOf = (keys: string[], options: OnboardingForm["modules"]) =>
  options.filter((o) => keys.includes(o.key)).map((o) => o.name);

/** Read-only view once the application is in the team's hands. */
export function OnboardingSubmittedState({ form }: { form: OnboardingForm }) {
  const status = ONBOARDING_STATUS_LABEL[form.status];
  const requested = [
    ...namesOf(form.requested_modules, form.modules),
    ...namesOf(form.requested_integrations, form.integrations),
  ];

  return (
    <>
      <CardHeader
        title={form.business.business_name ?? "Your application"}
        description={form.submitted_at ? `Submitted ${formatDateTimeLabel(form.submitted_at)}` : undefined}
        right={<Badge variant={status.variant}>{status.label}</Badge>}
      />
      <CardContent className="space-y-4">
        <EmptyState
          icon={CheckCircle2}
          title="Thanks, we've got your application"
          description="The Parts Manager team will review it and email you when your account is ready. Nothing is switched on until then."
          className="py-6"
        />
        {requested.length ? (
          <div>
            <p className="text-xs font-semibold text-fg/70">You asked for</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {requested.map((name) => (
                <Badge key={name} variant="outline">
                  {name}
                </Badge>
              ))}
            </div>
          </div>
        ) : null}
      </CardContent>
    </>
  );
}
