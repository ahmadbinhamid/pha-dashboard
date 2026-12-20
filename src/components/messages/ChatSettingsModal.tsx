import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Users } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { InlineNotice } from "@/components/ui/InlineNotice";
import { Input } from "@/components/ui/Input";
import Link from "@/components/ui/Link";
import { Modal, ModalContent, ModalDescription, ModalFooter, ModalHeader, ModalTitle } from "@/components/ui/Modal";
import { SingleSelect } from "@/components/ui/SingleSelect";
import { Skeleton } from "@/components/ui/Skeleton";
import { Switch } from "@/components/ui/Switch";
import { Textarea } from "@/components/ui/Textarea";
import { ChatAvailabilityPicker } from "@/components/messages/ChatAvailabilityPicker";
import { ChatHoursEditor } from "@/components/messages/ChatHoursEditor";
import { useChatSettings, useChatSettingsSave } from "@/hooks/useChat";
import { CHAT_TIMEZONE_OPTIONS } from "@/config/chat";
import { chatSettingsFormSchema, type ChatSettingsFormValues } from "@/lib/validation/chat";
import type { ChatSettings } from "@/types/chat";

interface ChatSettingsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const toFormValues = (s: ChatSettings): ChatSettingsFormValues => ({
  enabled: s.enabled,
  bot_name: s.bot_name,
  greeting: s.greeting,
  offline_message: s.offline_message,
  availability_mode: s.availability_mode,
  timezone: s.timezone,
  hours: s.hours,
  email_offline_replies: s.email_offline_replies,
});

export function ChatSettingsModal({ open, onOpenChange }: ChatSettingsModalProps) {
  const { settings } = useChatSettings();
  const save = useChatSettingsSave(() => onOpenChange(false));
  const { register, control, handleSubmit, reset, watch, formState: { errors } } = useForm<ChatSettingsFormValues>({
    resolver: zodResolver(chatSettingsFormSchema),
  });

  useEffect(() => {
    if (open && settings) reset(toFormValues(settings));
  }, [open, settings, reset]);

  const mode = watch("availability_mode");
  const hours = watch("hours") ?? [];
  // Zod reports hours by array index; the editor shows them per weekday.
  const hourErrors = Object.fromEntries(
    hours.flatMap((h, i) => {
      const e = errors.hours?.[i];
      const message = e?.close?.message ?? e?.open?.message ?? e?.message;
      return message ? [[h.day, message]] : [];
    }),
  );

  return (
    <Modal open={open} onOpenChange={onOpenChange}>
      <ModalContent className="max-w-2xl">
        <ModalHeader>
          <ModalTitle>Website chat settings</ModalTitle>
          <ModalDescription>How the chat bubble on your store greets shoppers, and when it shows you as online.</ModalDescription>
        </ModalHeader>
        {!settings ? (
          <Skeleton className="h-80 w-full rounded-xl" />
        ) : (
          <form onSubmit={handleSubmit((v) => save.mutate(v))} className="space-y-5">
            <Controller
              control={control}
              name="enabled"
              render={({ field }) => (
                <Switch
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  label="Show chat on the website"
                  description="Adds a chat bubble to every page of your store."
                />
              )}
            />
            <FormField label="Assistant name" required error={errors.bot_name?.message}>
              <Input {...register("bot_name")} />
            </FormField>
            <FormField
              label="Greeting"
              required
              hint="{site} becomes your store name."
              error={errors.greeting?.message}
            >
              <Textarea size="sm" rows={2} {...register("greeting")} />
            </FormField>
            <FormField
              label="When you're offline"
              required
              hint="Shown once a shopper finishes with the assistant outside your hours."
              error={errors.offline_message?.message}
            >
              <Textarea size="sm" rows={2} {...register("offline_message")} />
            </FormField>

            <FormField label="Show us as online">
              <Controller
                control={control}
                name="availability_mode"
                render={({ field }) => <ChatAvailabilityPicker value={field.value} onChange={field.onChange} />}
              />
            </FormField>

            {mode === "hours" && (
              <>
                <FormField label="Time zone">
                  <Controller
                    control={control}
                    name="timezone"
                    render={({ field }) => (
                      <SingleSelect options={CHAT_TIMEZONE_OPTIONS} value={field.value} onChange={field.onChange} />
                    )}
                  />
                </FormField>
                <FormField label="Opening hours">
                  <Controller
                    control={control}
                    name="hours"
                    render={({ field }) => <ChatHoursEditor value={field.value} onChange={field.onChange} errors={hourErrors} />}
                  />
                </FormField>
              </>
            )}

            <Controller
              control={control}
              name="email_offline_replies"
              render={({ field }) => (
                <Switch
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  label="Email replies to customers who've left"
                  description="If a shopper isn't on the site when you reply, they get your reply by email."
                />
              )}
            />

            <InlineNotice variant="info" icon={Users}>
              Who can see a teammate's chats, or assign chats, is set per role in{" "}
              <Link href="/settings/roles" className="font-medium text-accent hover:underline">
                Settings › Roles
              </Link>
              .
            </InlineNotice>

            <ModalFooter>
              <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" disabled={save.isPending}>
                Save
              </Button>
            </ModalFooter>
          </form>
        )}
      </ModalContent>
    </Modal>
  );
}
