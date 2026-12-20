import { useSearchParams } from "react-router-dom";

const TAB_PARAM = "tab";

/** The open tab, in the URL. Switching drops the old tab's list filters. */
export function useTabParam<T extends string>(tabs: readonly T[], fallback: T) {
  const [params, setParams] = useSearchParams();
  const tab = tabs.find((id) => id === params.get(TAB_PARAM)) ?? fallback;
  const setTab = (next: string) => {
    if (next !== tab) setParams({ [TAB_PARAM]: next }, { replace: true });
  };
  return [tab, setTab] as const;
}
