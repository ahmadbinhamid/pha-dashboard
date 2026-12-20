import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarClock, Plus } from "lucide-react";
import { ReportScheduleCard } from "@/components/reports/ReportScheduleCard";
import { ReportScheduleModal } from "@/components/reports/ReportScheduleModal";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { REPORT_SCHEDULE_LIMIT } from "@/config/reports";
import { useToast } from "@/context";
import { deleteReportSchedule, getReportSchedules, REPORT_SCHEDULES_QUERY_KEY, sendReportScheduleNow, updateReportSchedule } from "@/lib/api/reports";
import { pluralize } from "@/utils/format";
import type { ReportSchedule } from "@/types/reports";

/** Reports that email themselves: list, pause, send now, edit, delete. */
export function ReportSchedulesPanel() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<ReportSchedule | "new" | null>(null);
  const [deleting, setDeleting] = useState<ReportSchedule | null>(null);

  const { data, isLoading, isError, error } = useQuery({ queryKey: REPORT_SCHEDULES_QUERY_KEY, queryFn: getReportSchedules });
  const schedules = data?.data ?? [];

  const refresh = () => queryClient.invalidateQueries({ queryKey: REPORT_SCHEDULES_QUERY_KEY });
  const onError = (err: Error) => {
    toast({ title: "That didn't work", description: err.message, tone: "danger" });
  };

  const toggle = useMutation({
    mutationFn: ({ _id, is_active }: Pick<ReportSchedule, "_id" | "is_active">) => updateReportSchedule(_id, { is_active }),
    onSuccess: refresh,
    onError,
  });
  const sendNow = useMutation({
    mutationFn: (schedule: ReportSchedule) => sendReportScheduleNow(schedule._id),
    onSuccess: (_res, { recipients }) => {
      toast({ title: "Report sent", description: `On its way to ${pluralize(recipients.length, "person").replace("persons", "people")}.`, tone: "success" });
      void refresh();
    },
    onError,
  });
  const remove = useMutation({
    mutationFn: (schedule: ReportSchedule) => deleteReportSchedule(schedule._id),
    onSuccess: () => {
      toast({ title: "Schedule deleted", tone: "success" });
      setDeleting(null);
      void refresh();
    },
    onError,
  });

  const addButton = (
    <Button type="button" size="sm" onClick={() => setEditing("new")}>
      <Plus className="h-4 w-4" />
      Schedule a report
    </Button>
  );

  return (
    <div className="space-y-4">
      {schedules.length > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-fg/60">Emailed automatically, on Sydney time.</p>
          {schedules.length < REPORT_SCHEDULE_LIMIT ? addButton : null}
        </div>
      ) : null}

      {isLoading ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <Skeleton className="h-44 rounded-2xl" />
          <Skeleton className="h-44 rounded-2xl" />
        </div>
      ) : schedules.length === 0 ? (
        <Card className="shadow-card">
          <EmptyState
            icon={CalendarClock}
            title={isError ? "Couldn't load your schedules" : "Get reports by email"}
            description={isError ? error.message : "Send yourself or your team a daily, weekly or monthly summary, with the full reports attached."}
            action={isError ? undefined : addButton}
            className="py-16"
          />
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {schedules.map((schedule) => (
            <ReportScheduleCard
              key={schedule._id}
              schedule={schedule}
              isSending={sendNow.isPending && sendNow.variables._id === schedule._id}
              isToggling={toggle.isPending && toggle.variables._id === schedule._id}
              onToggle={(is_active) => toggle.mutate({ _id: schedule._id, is_active })}
              onSendNow={() => sendNow.mutate(schedule)}
              onEdit={() => setEditing(schedule)}
              onDelete={() => setDeleting(schedule)}
            />
          ))}
        </div>
      )}

      {editing ? <ReportScheduleModal schedule={editing === "new" ? undefined : editing} onClose={() => setEditing(null)} /> : null}
      <ConfirmModal
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Delete this schedule?"
        description={`"${deleting?.name}" will stop being emailed. Pause it instead if you may want it back.`}
        confirmLabel="Delete"
        tone="danger"
        confirming={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting)}
      />
    </div>
  );
}
