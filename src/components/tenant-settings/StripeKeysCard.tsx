import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardHeader, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { SecretInput } from "@/components/ui/SecretInput";
import { CopyField } from "@/components/ui/CopyField";
import { SkeletonText } from "@/components/ui/Skeleton";
import { getStripeStatus, updateStripeKeys, updateStripeWebhookSecret } from "@/lib/api/tenantSettings";
import type { UpdateStripeKeysPayload } from "@/types/tenantSettings";
import {
  stripeKeysFormSchema,
  webhookSecretFormSchema,
  type StripeKeysFormValues,
  type WebhookSecretFormValues,
} from "@/lib/validation/stripeKeys";
import { InlineNotice } from "@/components/ui/InlineNotice";
import { IntegrationFormActions } from "@/components/settings/integrations/IntegrationFormActions";
import { useToast } from "@/context";

const STRIPE_KEYS_FORM_ID = "stripe-keys-form";

/** Stripe API keys, plus the webhook fallback when auto-setup failed. */
export function StripeKeysCard() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { register, handleSubmit, reset, formState: { isDirty } } = useForm<StripeKeysFormValues>({
    resolver: zodResolver(stripeKeysFormSchema),
    defaultValues: { secret_key: "", publishable_key: "" },
  });

  const {
    register: registerWebhook,
    handleSubmit: handleWebhookSubmit,
    reset: resetWebhook,
    watch: watchWebhook,
  } = useForm<WebhookSecretFormValues>({
    resolver: zodResolver(webhookSecretFormSchema),
    defaultValues: { webhook_secret: "" },
  });
  const webhookSecretInput = watchWebhook("webhook_secret");

  const { data, isLoading } = useQuery({
    queryKey: ["stripe-status"],
    queryFn: getStripeStatus,
  });
  const status = data?.data;

  useEffect(() => {
    // Never pre-filled: the API never returns it, so blank means "unchanged".
    reset({ secret_key: "", publishable_key: status?.publishable_key ?? "" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status?.publishable_key]);

  const keysMutation = useMutation({
    mutationFn: updateStripeKeys,
    onSuccess: () => {
      reset((current) => ({ ...current, secret_key: "" }));
      void queryClient.invalidateQueries({ queryKey: ["stripe-status"] });
      void queryClient.invalidateQueries({ queryKey: ["tenant-settings"] });
      toast({ title: "Stripe keys saved", tone: "success" });
    },
    onError: (err: Error) => toast({ title: "Couldn't save Stripe keys", description: err.message, tone: "danger" }),
  });

  const webhookSecretMutation = useMutation({
    mutationFn: updateStripeWebhookSecret,
    onSuccess: () => {
      resetWebhook({ webhook_secret: "" });
      void queryClient.invalidateQueries({ queryKey: ["stripe-status"] });
    },
  });

  const onSubmit = (form: StripeKeysFormValues) => {
    // Blank secret_key is omitted, not sent as "", so the saved key is kept.
    const payload: UpdateStripeKeysPayload = { publishable_key: form.publishable_key };
    if (form.secret_key) payload.secret_key = form.secret_key;
    keysMutation.mutate(payload);
  };

  const onSubmitWebhookSecret = (values: WebhookSecretFormValues) => {
    webhookSecretMutation.mutate(values.webhook_secret);
  };

  const handleDisconnect = () => {
    keysMutation.mutate({ secret_key: "" });
  };

  return (
    <Card>
      <IntegrationFormActions formId={STRIPE_KEYS_FORM_ID} dirty={isDirty} saving={keysMutation.isPending} onDiscard={() => reset()} />
      <CardHeader title="API keys" description="Card payments go straight to this store's own Stripe account." />
      <CardContent className="space-y-6">
        {isLoading ? (
          <SkeletonText lines={3} />
        ) : (
          <>
            {status?.last_error && (
              <InlineNotice variant="danger">{status.last_error}</InlineNotice>
            )}

            <form id={STRIPE_KEYS_FORM_ID} className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
              <FormField
                label="Secret key"
                hint={status?.connected ? "Leave blank to keep the currently saved key." : "e.g. sk_live_… or sk_test_… — found in your Stripe Dashboard under Developers → API keys."}
              >
                <SecretInput
                  {...register("secret_key")}
                  placeholder={status?.connected ? "•••••••••••••••••••• (saved)" : "sk_live_…"}
                  autoComplete="off"
                />
              </FormField>

              <FormField label="Publishable key" hint="Safe to share — used to initialize card payment forms.">
                <Input {...register("publishable_key")} placeholder="pk_live_…" autoComplete="off" />
              </FormField>

              {status?.connected && (
                <div>
                  <Button type="button" variant="outline" onClick={handleDisconnect} disabled={keysMutation.isPending}>
                    Disconnect Stripe account
                  </Button>
                </div>
              )}
            </form>

            {status?.connected && (
              <div className="space-y-3 border-t border-border pt-6">
                <div>
                  <p className="text-sm font-semibold text-fg">Webhook</p>
                  <p className="mt-0.5 text-xs text-fg/55">
                    Confirms payments and refunds automatically. It's added to Stripe when you connect; if that failed
                    (for example with a restricted key), add it by hand below.
                  </p>
                </div>

                {status.webhook_configured ? (
                  <p className="text-sm text-ok">Webhook connected.</p>
                ) : (
                  <form className="space-y-3" onSubmit={handleWebhookSubmit(onSubmitWebhookSecret)}>
                    {status.webhook_url && (
                      <FormField label="Webhook URL" hint="Add this as an endpoint in Stripe Dashboard → Developers → Webhooks.">
                        <CopyField value={status.webhook_url} />
                      </FormField>
                    )}
                    <FormField label="Signing secret" hint="Paste the whsec_… value Stripe shows after creating the endpoint.">
                      <div className="flex gap-2">
                        <SecretInput {...registerWebhook("webhook_secret")} placeholder="whsec_…" autoComplete="off" />
                        <Button
                          type="submit"
                          disabled={!webhookSecretInput || webhookSecretMutation.isPending}
                        >
                          Save
                        </Button>
                      </div>
                    </FormField>
                    {webhookSecretMutation.isError && (
                      <p className="text-xs font-medium text-danger">
                        {(webhookSecretMutation.error as Error)?.message || "Failed to save"}
                      </p>
                    )}
                  </form>
                )}
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
