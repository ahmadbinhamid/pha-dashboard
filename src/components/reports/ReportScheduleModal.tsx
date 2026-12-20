import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ReportChecklist } from "@/components/reports/ReportChecklist";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { Modal, ModalContent, ModalDescription, ModalFooter, ModalHeader, ModalTitle } from "@/components/ui/Modal";
import { SingleSelect } from "@/components/ui/SingleSelect";
import { TagInput } from "@/components/ui/TagInput";
import { DIGEST_FREQUENCY_OPTIONS, DIGEST_MONTH_DAY_OPTIONS, DIGEST_WEEKDAY_OPTIONS } from "@/config/inventoryDigest";
import { DEFAULT_SCHEDULE_REPORTS, REPORT_FORMAT_OPTIONS } from "@/config/reports";
import { useAuth, useToast } from "@/context";
import { createReportSchedule, REPORT_SCHEDULES_QUERY_KEY, updateReportSchedule } from "@/lib/api/reports";
import { reportScheduleFormSchema, type ReportScheduleFormValues } from "@/lib/validation/reportSchedule";
import type { ReportFormat, ReportSchedule } from "@/types/reports";

interface ReportScheduleModalProps {
  // Left out to create a new one.
  schedule?: ReportSchedule;
  onClose: () => void;
}

const COVERS_HINT: Record<ReportScheduleFormValues["frequency"], string> = {
  daily: "Each email covers the day before. Times are Sydney time.",
  weekly: "Each email covers the 7 days before it. Times are Sydney time.",
  monthly: "Each email covers the whole month before. Times are Sydney time.",
};

function toFormValues(schedule: ReportSchedule | undefined, ownEmail: string | undefined): ReportScheduleFormValues {
  return {
    name: schedule?.name ?? "Sales summary",
    reports: schedule?.reports ?? DEFAULT_SCHEDULE_REPORTS,
    formats: schedule?.formats ?? ["pdf"],
    recipients: schedule?.recipients ?? (ownEmail ? [ownEmail] : []),
    frequency: schedule?.frequency ?? "weekly",
    weekday: String(schedule?.weekday ?? 1),
    monthDay: String(schedule?.month_day ?? 1),
    sendTime: schedule?.send_time ?? "08:00",
  };
}

export function ReportScheduleModal({ schedule, onClose }: ReportScheduleModalProps) {
  const { toast } = useToast();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const {
    register,
    control,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<ReportScheduleFormValues>({
    resolver: zodResolver(reportScheduleFormSchema),
    defaultValues: toFormValues(schedule, user?.email),
  });
  const frequency = watch("frequency");

  const save = useMutation({
    mutationFn: ({ weekday, monthDay, sendTime, ...values }: ReportScheduleFormValues) => {
      const input = { ...values, weekday: Number(weekday), month_day: Number(monthDay), send_time: sendTime };
      return schedule ? updateReportSchedule(schedule._id, input) : createReportSchedule({ ...input, is_active: true });
    },
    onSuccess: () => {
      toast({ title: schedule ? "Schedule updated" : "Report scheduled", tone: "success" });
      void queryClient.invalidateQueries({ queryKey: REPORT_SCHEDULES_QUERY_KEY });
      onClose();
    },
    onError: (err: Error) => {
      toast({ title: "Couldn't save the schedule", description: err.message, tone: "danger" });
    },
  });

  return (
    <Modal open onOpenChange={(open) => !open && onClose()}>
      <ModalContent className="max-w-2xl">
        <form onSubmit={handleSubmit((values) => save.mutate(values))}>
          <ModalHeader>
            <ModalTitle>{schedule ? "Edit scheduled report" : "Schedule a report"}</ModalTitle>
            <ModalDescription>Emailed for you as often as you like, with the full reports attached.</ModalDescription>
          </ModalHeader>

          <div className="space-y-4">
            <FormField label="Name" htmlFor="schedule-name" required error={errors.name?.message} hint="Shown as the email's subject.">
              <Input id="schedule-name" {...register("name")} />
            </FormField>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <FormField label="How often">
                <Controller
                  control={control}
                  name="frequency"
                  render={({ field }) => (
                    <SingleSelect aria-label="How often" options={DIGEST_FREQUENCY_OPTIONS} value={field.value} onChange={field.onChange} />
                  )}
                />
              </FormField>
              {frequency === "weekly" && (
                <FormField label="Day">
                  <Controller
                    control={control}
                    name="weekday"
                    render={({ field }) => <SingleSelect aria-label="Day" options={DIGEST_WEEKDAY_OPTIONS} value={field.value} onChange={field.onChange} />}
                  />
                </FormField>
              )}
              {frequency === "monthly" && (
                <FormField label="Day of month">
                  <Controller
                    control={control}
                    name="monthDay"
                    render={({ field }) => (
                      <SingleSelect aria-label="Day of month" options={DIGEST_MONTH_DAY_OPTIONS} value={field.value} onChange={field.onChange} />
                    )}
                  />
                </FormField>
              )}
              <FormField label="Time" htmlFor="schedule-time" error={errors.sendTime?.message}>
                <Input id="schedule-time" type="time" {...register("sendTime")} />
              </FormField>
            </div>
            <p className="-mt-2 text-xs text-fg/55">{COVERS_HINT[frequency]}</p>

            <FormField label="Send to" htmlFor="schedule-recipients" required error={errors.recipients?.message} hint="Press Enter after each email address.">
              <Controller
                control={control}
                name="recipients"
                render={({ field }) => (
                  <TagInput
                    id="schedule-recipients"
                    placeholder="name@example.com"
                    value={field.value}
                    onChange={(emails) => field.onChange([...new Set(emails.map((e) => e.toLowerCase()))])}
                  />
                )}
              />
            </FormField>

            <FormField label="Reports" required error={errors.reports?.message}>
              <Controller control={control} name="reports" render={({ field }) => <ReportChecklist value={field.value} onChange={field.onChange} />} />
            </FormField>

            <FormField label="Attach as" error={errors.formats?.message}>
              <Controller
                control={control}
                name="formats"
                render={({ field }) => (
                  <div className="flex gap-6">
                    {REPORT_FORMAT_OPTIONS.map(({ value, label }) => (
                      <Checkbox
                        key={value}
                        label={label}
                        checked={field.value.includes(value)}
                        onChange={(e) =>
                          field.onChange(e.target.checked ? [...field.value, value] : field.value.filter((f: ReportFormat) => f !== value))
                        }
                      />
                    ))}
                  </div>
                )}
              />
            </FormField>
          </div>

          <ModalFooter>
            <Button type="button" variant="secondary" size="md" disabled={save.isPending} onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="md" disabled={save.isPending}>
              {save.isPending ? "Saving…" : schedule ? "Save changes" : "Schedule report"}
            </Button>
          </ModalFooter>
        </form>
      </ModalContent>
    </Modal>
  );
}
