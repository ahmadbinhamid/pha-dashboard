import { useQueryParams } from "@/hooks/useQueryParams";
import { getPresetRange, toDateRange, type DateRangeValue } from "@/utils/dateRange";

/** A from/to range in the URL; none, or a bad one, is the last N days. */
export function useDateRangeParam(defaultDays: number) {
  const [params, patch] = useQueryParams();
  const preset = getPresetRange(defaultDays);
  const picked = toDateRange(params.get("from"), params.get("to"));
  const range: DateRangeValue = picked.from ? picked : preset;

  // The default is left out, so a bookmarked page keeps rolling forward.
  const setRange = ({ from = "", to = "" }: DateRangeValue) => {
    const isDefault = from === preset.from && to === preset.to;
    patch(isDefault ? { from: "", to: "" } : { from, to });
  };

  return [range, setRange] as const;
}
