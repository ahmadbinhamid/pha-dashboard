import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { Can } from "@/components/auth/Can";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader } from "@/components/ui/Card";
import { FormField } from "@/components/ui/FormField";
import { InlineNotice } from "@/components/ui/InlineNotice";
import { Input } from "@/components/ui/Input";
import { PERMISSIONS } from "@/config/permissions";
import { CAMPAIGNS_QUERY_KEY } from "@/lib/api/campaigns";
import { useToast } from "@/context";
import { MAILJET_STATUS_QUERY_KEY, getMailjetStatus, refreshMailjetSender, setMailjetSender } from "@/lib/api/mailjet";
import { mailjetSenderFormSchema, type MailjetSenderFormValues } from "@/lib/validation/mailjetSettings";
import type { MailjetSenderStatus, MailjetStatus } from "@/types/mailjet";

const SENDER_BADGE: Record<MailjetSenderStatus, { label: string; variant: "ok" | "warn" | "muted" }> = {
  active: { label: "Active", variant: "ok" },
  pending: { label: "Waiting for activation", variant: "warn" },
  none: { label: "Not set", variant: "muted" },
};

/** The From address; Mailjet only sends from one it has activated. */
export function MailjetSenderCard() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data } = useQuery({ queryKey: MAILJET_STATUS_QUERY_KEY, queryFn: getMailjetStatus });
  const status = data?.data;

  const { register, handleSubmit, reset, formState: { errors, isDirty } } = useForm<MailjetSenderFormValues>({
    resolver: zodResolver(mailjetSenderFormSchema),
    defaultValues: { email: "", name: "" },
  });

  useEffect(() => {
    reset({ email: status?.sender_email ?? "", name: status?.sender_name ?? "" });
  }, [reset, status?.sender_email, status?.sender_name]);

  const onSaved = (next: MailjetStatus) => {
    queryClient.setQueryData(MAILJET_STATUS_QUERY_KEY, { data: next });
    void queryClient.invalidateQueries({ queryKey: CAMPAIGNS_QUERY_KEY });
  };
  const onError = (title: string) => (err: Error) => toast({ title, description: err.message, tone: "danger" });

  const saveMutation = useMutation({
    mutationFn: setMailjetSender,
    onSuccess: (res) => {
      onSaved(res.data);
      const active = res.data.sender_status === "active";
      toast({ title: active ? "Sender ready" : "Check your inbox to activate it", tone: "success" });
    },
    onError: onError("Couldn't save the sender"),
  });
  const refreshMutation = useMutation({
    mutationFn: refreshMailjetSender,
    onSuccess: (res) => {
      onSaved(res.data);
      if (res.data.sender_status !== "active") toast({ title: "Not activated yet", tone: "warning" });
    },
    onError: onError("Couldn't check the sender"),
  });

  if (!status?.connected) return null;
  const badge = SENDER_BADGE[status.sender_status];

  return (
    <Card>
      <CardHeader
        title="Sender address"
        description="The From address on campaigns. Use one on your own domain so mail lands in inboxes, not spam."
        right={<Badge variant={badge.variant}>{badge.label}</Badge>}
      />
      <CardContent className="space-y-4">
        {status.sender_status === "pending" ? (
          <InlineNotice variant="warn">
            Mailjet emailed an activation link to {status.sender_email}. Open it, then check again here. Until then,
            campaigns keep going out through your SMTP mailbox.
          </InlineNotice>
        ) : null}

        <Can permission={PERMISSIONS.integrations.update}>
          <form className="space-y-4" onSubmit={handleSubmit((values) => saveMutation.mutate(values))}>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="From email" required error={errors.email?.message}>
                <Input type="email" {...register("email")} placeholder="news@yourstore.com.au" autoComplete="off" />
              </FormField>
              <FormField label="From name" hint="Defaults to your business name." error={errors.name?.message}>
                <Input {...register("name")} autoComplete="off" />
              </FormField>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" variant="primary" disabled={!isDirty || saveMutation.isPending}>
                Save sender
              </Button>
              {status.sender_status === "pending" ? (
                <Button type="button" variant="secondary" disabled={refreshMutation.isPending} onClick={() => refreshMutation.mutate()}>
                  <RefreshCw className="h-4 w-4" />
                  Check activation
                </Button>
              ) : null}
            </div>
          </form>
        </Can>
      </CardContent>
    </Card>
  );
}
