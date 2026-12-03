import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardHeader, CardContent } from "@/components/ui/Card";
import { OptionTile } from "@/components/ui/OptionTile";
import { IntegrationFormActions } from "@/components/settings/integrations/IntegrationFormActions";
import { useToast } from "@/context";
import { updateTenantSettings } from "@/lib/api/tenantSettings";
import type { PaymentDomainMode, TenantSettings } from "@/types/tenantSettings";
import { paymentDomainFormSchema, type PaymentDomainFormValues } from "@/lib/validation/tenantSettings";

const PAYMENT_DOMAIN_FORM_ID = "payment-domain-form";

function toFormState(settings: TenantSettings): PaymentDomainFormValues {
  return { payment_domain_mode: settings.payment_domain_mode ?? "default" };
}

/** Which domain payment links use, as two choices with a link preview. */
export function PaymentDomainForm({ settings }: { settings: TenantSettings }) {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { control, handleSubmit, reset, formState: { isDirty } } = useForm<PaymentDomainFormValues>({
    resolver: zodResolver(paymentDomainFormSchema),
    defaultValues: toFormState(settings),
  });

  useEffect(() => {
    reset(toFormState(settings));
  }, [settings, reset]);

  const mutation = useMutation({
    mutationFn: updateTenantSettings,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["tenant-settings"] });
      toast({ title: "Payment link domain saved", tone: "success" });
    },
    onError: (err: Error) => toast({ title: "Couldn't save payment link domain", description: err.message, tone: "danger" }),
  });

  const choices: { value: PaymentDomainMode; label: string; preview: string }[] = [
    { value: "default", label: "Platform domain", preview: settings.payment_link_preview.default },
    { value: "vendor_slug", label: `Your store domain (${settings.slug})`, preview: settings.payment_link_preview.vendor_slug },
  ];

  return (
    <form id={PAYMENT_DOMAIN_FORM_ID} onSubmit={handleSubmit((values) => mutation.mutate(values))}>
      <IntegrationFormActions formId={PAYMENT_DOMAIN_FORM_ID} dirty={isDirty} saving={mutation.isPending} onDiscard={() => reset()} />
      <Card>
        <CardHeader title="Payment page address" description="The domain shoppers see on payment, link and subscription pages." />
        <CardContent>
          <Controller
            control={control}
            name="payment_domain_mode"
            render={({ field }) => (
              <div role="radiogroup" aria-label="Payment domain" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {choices.map((choice) => (
                  <OptionTile
                    key={choice.value}
                    selected={field.value === choice.value}
                    onSelect={() => field.onChange(choice.value)}
                    className="space-y-2 p-3 pr-8"
                  >
                    <span className="block text-sm font-semibold text-fg">{choice.label}</span>
                    <span className="block text-2xs text-fg/55">Links look like</span>
                    <span className="block break-all rounded-md bg-bg-2 px-2 py-1.5 font-mono text-xs text-fg/80">{choice.preview}</span>
                  </OptionTile>
                ))}
              </div>
            )}
          />
        </CardContent>
      </Card>
    </form>
  );
}
