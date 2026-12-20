import { useCallback, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/context";
import { DASHBOARD_WIDGETS, DEFAULT_WIDGETS, OPTIONAL_WIDGETS, WIDGET_SPAN } from "@/config/dashboardWidgets";
import { useMyAccess } from "@/hooks/useMyAccess";
import { DASHBOARD_LAYOUT_QUERY_KEY, getDashboardLayout, resetDashboardLayout, saveDashboardLayout } from "@/lib/api/dashboard";
import { arrangeWidgets, moveWidget } from "@/utils/dashboardLayout";
import type { DashboardLayout, DashboardWidgetKey, WidgetSize } from "@/types/dashboard";

const STARTING_SIZE = new Map([...DEFAULT_WIDGETS, ...OPTIONAL_WIDGETS].map((w) => [w.key, w.size]));

/** This person's dashboard arrangement, with a draft while they edit it. */
export function useDashboardLayout() {
  const { can } = useMyAccess();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<DashboardLayout | null>(null);

  const { data, isPending } = useQuery({ queryKey: DASHBOARD_LAYOUT_QUERY_KEY, queryFn: getDashboardLayout });
  const saved = data?.data ?? null;

  const arranged = useMemo(
    () =>
      arrangeWidgets(saved, {
        defaults: DEFAULT_WIDGETS,
        optional: OPTIONAL_WIDGETS,
        span: WIDGET_SPAN,
        canSee: (key) => can(DASHBOARD_WIDGETS[key].permission),
      }),
    [saved, can],
  );

  const onSaved = (title: string) => (res: unknown) => {
    queryClient.setQueryData(DASHBOARD_LAYOUT_QUERY_KEY, res);
    setDraft(null);
    toast({ title, tone: "success" });
  };
  const onError = (err: Error) => {
    toast({ title: "Couldn't save your dashboard", description: err.message, tone: "danger" });
  };
  const save = useMutation({ mutationFn: saveDashboardLayout, onSuccess: onSaved("Dashboard saved"), onError });
  const reset = useMutation({ mutationFn: resetDashboardLayout, onSuccess: onSaved("Dashboard back to default"), onError });

  const edit = (change: (layout: DashboardLayout) => DashboardLayout) => setDraft((current) => current && change(current));
  const move = useCallback((key: string, overKey: string) => edit((d) => ({ ...d, widgets: moveWidget(d.widgets, key, overKey) })), []);
  const resize = (key: DashboardWidgetKey, size: WidgetSize) =>
    edit((d) => ({ ...d, widgets: d.widgets.map((w) => (w.key === key ? { ...w, size } : w)) }));
  const hide = (key: DashboardWidgetKey) =>
    edit((d) => ({ widgets: d.widgets.filter((w) => w.key !== key), hidden: [...d.hidden, key] }));
  const add = (key: DashboardWidgetKey) =>
    edit((d) => ({
      // At the top, where the person is looking when they add it.
      widgets: [{ key, size: STARTING_SIZE.get(key) ?? "third" }, ...d.widgets],
      hidden: d.hidden.filter((k) => k !== key),
    }));

  return {
    layout: draft ?? arranged,
    isLoading: isPending,
    isEditing: draft !== null,
    isCustomised: saved !== null,
    isSaving: save.isPending || reset.isPending,
    startEditing: () => setDraft(arranged),
    cancel: () => setDraft(null),
    save: () => draft && save.mutate(draft),
    reset: () => reset.mutate(),
    move,
    resize,
    hide,
    add,
  };
}
