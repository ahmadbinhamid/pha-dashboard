import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plug, Unplug } from "lucide-react";
import { Can } from "@/components/auth/Can";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader } from "@/components/ui/Card";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { FormField } from "@/components/ui/FormField";
import { InlineNotice } from "@/components/ui/InlineNotice";
import { Input } from "@/components/ui/Input";
import { SecretInput } from "@/components/ui/SecretInput";
import { SkeletonText } from "@/components/ui/Skeleton";
import { PERMISSIONS } from "@/config/permissions";
import { CAMPAIGNS_QUERY_KEY } from "@/lib/api/campaigns";
import { useToast } from "@/context";
import { MAILJET_STATUS_QUERY_KEY, connectMailjet, disconnectMailjet, getMailjetStatus } from "@/lib/api/mailjet";
import { mailjetKeysFormSchema, type MailjetKeysFormValues } from "@/lib/validation/mailjetSettings";
import { formatDateTime } from "@/utils/format";
import type { MailjetStatus } from "@/types/mailjet";

const EMPTY_KEYS: MailjetKeysFormValues = { api_key: "", secret_key: "" };

/** The tenant's own Mailjet keys: connect, replace or disconnect. */
export function MailjetSettingsCard() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [replacing, setReplacing] = useState(false);
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);

  const { data, isLoading } = useQuery({ queryKey: MAILJET_STATUS_QUERY_KEY, queryFn: getMailjetStatus });
  const status = data?.data;
  const hasAccount = !!status && status.connection_status !== "not_connected";

  const { register, handleSubmit, reset, formState: { errors } } = useForm<MailjetKeysFormValues>({
    resolver: zodResolver(mailjetKeysFormSchema),
    defaultValues: EMPTY_KEYS,
  });

  const onSaved = (next: MailjetStatus) => {
    queryClient.setQueryData(MAILJET_STATUS_QUERY_KEY, { data: next });
    void queryClient.invalidateQueries({ queryKey: CAMPAIGNS_QUERY_KEY });
  };

  const connectMutation = useMutation({
    mutationFn: connectMailjet,
    onSuccess: (res) => {
      onSaved(res.data);
      reset(EMPTY_KEYS);
      setReplacing(false);
      toast({ title: "Mailjet connected", tone: "success" });
    },
    onError: (err: Error) => toast({ title: "Couldn't connect Mailjet", description: err.message, tone: "danger" }),
  });

  const disconnectMutation = useMutation({
    mutationFn: disconnectMailjet,
    onSuccess: (res) => {
      onSaved(res.data);
      setConfirmDisconnect(false);
      toast({ title: "Mailjet disconnected", tone: "success" });
    },
    onError: (err: Error) => toast({ title: "Couldn't disconnect Mailjet", description: err.message, tone: "danger" }),
  });

  const showForm = !hasAccount || replacing;

  return (
    <Card>
      <CardHeader
        title="Mailjet account"
        description="Campaigns go out from your own Mailjet account. Keys are checked with Mailjet, then stored encrypted."
        right={hasAccount ? <Badge variant={status?.connected ? "ok" : "danger"}>{status?.connected ? "Connected" : "Needs attention"}</Badge> : null}
      />
      <CardContent className="space-y-4">
        {isLoading ? (
          <SkeletonText lines={4} />
        ) : (
          <>
            {status?.last_error ? <InlineNotice variant="danger">{status.last_error}</InlineNotice> : null}

            {hasAccount ? (
              <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-fg/55">Account</dt>
                  <dd className="font-medium text-fg">{status?.account_email ?? "—"}</dd>
                </div>
                <div>
                  <dt className="text-xs text-fg/55">API key</dt>
                  <dd className="font-medium text-fg">{status?.api_key_hint ?? "—"}</dd>
                </div>
                <div>
                  <dt className="text-xs text-fg/55">Connected</dt>
                  <dd className="text-fg/80">{status?.connected_at ? formatDateTime(status.connected_at) : "—"}</dd>
                </div>
                <div>
                  <dt className="text-xs text-fg/55">Delivery tracking</dt>
                  <dd className="text-fg/80">{status?.webhook_registered ? "Live from Mailjet" : "Synced hourly"}</dd>
                </div>
              </dl>
            ) : (
              <InlineNotice variant="info">
                Until you connect, campaigns send through your SMTP mailbox: a smaller limit per send, without open or click
                tracking.
              </InlineNotice>
            )}

            {status?.webhook_error && hasAccount ? <InlineNotice variant="warn">{status.webhook_error}</InlineNotice> : null}

            <Can permission={PERMISSIONS.integrations.update}>
              {showForm ? (
                <form className="space-y-4" onSubmit={handleSubmit((values) => connectMutation.mutate(values))}>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <FormField label="API key" required error={errors.api_key?.message}>
                      <Input {...register("api_key")} autoComplete="off" spellCheck={false} />
                    </FormField>
                    <FormField label="Secret key" required error={errors.secret_key?.message}>
                      <SecretInput {...register("secret_key")} autoComplete="off" />
                    </FormField>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button type="submit" variant="primary" disabled={connectMutation.isPending}>
                      <Plug className="h-4 w-4" />
                      {hasAccount ? "Save new keys" : "Connect Mailjet"}
                    </Button>
                    {replacing ? (
                      <Button type="button" variant="ghost" onClick={() => setReplacing(false)}>
                        Cancel
                      </Button>
                    ) : null}
                  </div>
                </form>
              ) : (
                <div className="flex flex-wrap gap-2 border-t border-border pt-4">
                  <Button type="button" variant="secondary" size="sm" onClick={() => setReplacing(true)}>
                    Replace keys
                  </Button>
                  <Button type="button" variant="outline" size="sm" onClick={() => setConfirmDisconnect(true)}>
                    <Unplug className="h-4 w-4" />
                    Disconnect
                  </Button>
                </div>
              )}
            </Can>
          </>
        )}
      </CardContent>

      <ConfirmModal
        open={confirmDisconnect}
        onOpenChange={setConfirmDisconnect}
        title="Disconnect Mailjet?"
        description="New campaigns will go out through your SMTP mailbox again, with a smaller limit per send and no tracking. Past stats are kept."
        confirmLabel="Disconnect"
        tone="danger"
        confirming={disconnectMutation.isPending}
        onConfirm={() => disconnectMutation.mutate()}
      />
    </Card>
  );
}
