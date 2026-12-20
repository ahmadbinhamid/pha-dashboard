import { useCallback } from "react";
import { useSearchParams } from "react-router-dom";

/** The query string, plus a writer that only touches the keys it is given. */
export function useQueryParams() {
  const [params, setParams] = useSearchParams();

  // An empty value drops the key, so an unfiltered page has a clean URL.
  const patch = useCallback(
    (changes: Record<string, string>) =>
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          for (const [key, value] of Object.entries(changes)) {
            if (value) next.set(key, value);
            else next.delete(key);
          }
          return next;
        },
        { replace: true },
      ),
    [setParams],
  );

  return [params, patch] as const;
}
