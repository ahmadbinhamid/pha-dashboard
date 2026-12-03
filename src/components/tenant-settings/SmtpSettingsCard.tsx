import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardHeader, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { SecretInput } from "@/components/ui/SecretInput";
import { SkeletonText } from "@/components/ui/Skeleton";
import { getSmtpStatus, updateSmtpCredentials } from "@/lib/api/tenantSettings";
import type { UpdateSmtpCredentialsPayload } from "@/types/tenantSettings";
import { smtpSettingsFormSchema, type SmtpSettingsFormValues } from "@/lib/validation/smtpSettings";
import { InlineNotice } from "@/components/ui/InlineNotice";
import { IntegrationFormActions } from "@/components/settings/integrations/IntegrationFormActions";
import { useToast } from "@/context";

const SMTP_SETTINGS_FORM_ID = "smtp-settings-form";

const EMPTY_FORM: SmtpSettingsFormValues = { host: "", port: "", user: "", pass: "", from_name: "", from_email: "" };

/** SMTP account that order emails are sent from. */
export function SmtpSettingsCard() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { register, handleSubmit, reset, formState: { isDirty } } = useForm<SmtpSettingsFormValues>({
    resolver: zodResolver(smtpSettingsFormSchema),
    defaultValues: EMPTY_FORM,
  });

  const { data, isLoading } = useQuery({
    queryKey: ["smtp-status"],
    queryFn: getSmtpStatus,
  });
  const status = data?.data;

  useEffect(() => {
    // Never pre-filled: the API never returns it, so blank means "unchanged".
    reset({
      host: status?.host ?? "",
      port: status?.port ? String(status.port) : "",
      user: status?.user ?? "",
      pass: "",
      from_name: status?.from_name ?? "",
      from_email: status?.from_email ?? "",
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status?.host, status?.port, status?.user, status?.from_name, status?.from_email]);

  const mutation = useMutation({
    mutationFn: updateSmtpCredentials,
    onSuccess: () => {
      reset((current) => ({ ...current, pass: "" }));
      void queryClient.invalidateQueries({ queryKey: ["smtp-status"] });
      toast({ title: "Email settings saved", tone: "success" });
    },
    onError: (err: Error) => toast({ title: "Couldn't save email settings", description: err.message, tone: "danger" }),
  });

  const onSubmit = (form: SmtpSettingsFormValues) => {
    // Blank pass is omitted, not sent as "", so the saved password is kept.
    const payload: UpdateSmtpCredentialsPayload = {
      host: form.host,
      port: form.port ? Number(form.port) : null,
      user: form.user,
      from_name: form.from_name,
      from_email: form.from_email,
    };
    if (form.pass) payload.pass = form.pass;
    mutation.mutate(payload);
  };

  const handleDisconnect = () => {
    mutation.mutate({ pass: "" });
  };

  return (
    <Card>
      <IntegrationFormActions formId={SMTP_SETTINGS_FORM_ID} dirty={isDirty} saving={mutation.isPending} onDiscard={() => reset()} />
      <CardHeader title="SMTP account" description="Order confirmations, shipping updates and receipts are sent from this mailbox." />
      <CardContent className="space-y-6">
        {isLoading ? (
          <SkeletonText lines={4} />
        ) : (
          <>
            {status?.last_error && (
              <InlineNotice variant="danger">{status.last_error}</InlineNotice>
            )}

            {!status?.connected && (
              <InlineNotice variant="warn">
                Until you add one, order emails are sent from the platform's mailbox, so replies won't reach you.
              </InlineNotice>
            )}

            <form id={SMTP_SETTINGS_FORM_ID} className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField label="SMTP host">
                  <Input {...register("host")} placeholder="smtp.gmail.com" autoComplete="off" />
                </FormField>
                <FormField label="SMTP port" hint="587 (STARTTLS) or 465 (TLS) are most common.">
                  <Input type="number" {...register("port")} placeholder="587" autoComplete="off" />
                </FormField>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField label="Username">
                  <Input {...register("user")} placeholder="you@yourstore.com" autoComplete="off" />
                </FormField>
                <FormField label="Password" hint={status?.connected ? "Leave blank to keep the currently saved password." : undefined}>
                  <SecretInput
                    {...register("pass")}
                    placeholder={status?.connected ? "•••••••••••••• (saved)" : "App password or SMTP password"}
                    autoComplete="off"
                  />
                </FormField>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField label="From name" hint="Defaults to your business name.">
                  <Input {...register("from_name")} autoComplete="off" />
                </FormField>
                <FormField label="From email" hint="Defaults to the username above.">
                  <Input type="email" {...register("from_email")} autoComplete="off" />
                </FormField>
              </div>

              {status?.connected && (
                <div>
                  <Button type="button" variant="outline" size="sm" onClick={handleDisconnect} disabled={mutation.isPending}>
                    Disconnect mailbox
                  </Button>
                </div>
              )}
            </form>
          </>
        )}
      </CardContent>
    </Card>
  );
}
