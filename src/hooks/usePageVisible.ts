import { useSyncExternalStore } from "react";

function subscribe(onChange: () => void) {
  document.addEventListener("visibilitychange", onChange);
  return () => document.removeEventListener("visibilitychange", onChange);
}

/** False while the tab is in the background or the window is hidden. */
export const usePageVisible = () => useSyncExternalStore(subscribe, () => document.visibilityState === "visible");
