import { useEffect, useMemo, useState } from "react";

/** Editable copy of saved data, with dirty tracking and reset. */
export function useDraft<S, T>(saved: S | undefined, toDraft: (saved: S) => T) {
  const [draft, setDraft] = useState<T | null>(saved ? toDraft(saved) : null);

  // A refetch after saving brings the draft back in line with the server.
  useEffect(() => {
    if (saved) setDraft(toDraft(saved));
  }, [saved, toDraft]);

  // Drafts are plain JSON form state, so a serialised compare is exact.
  const savedJson = useMemo(() => (saved ? JSON.stringify(toDraft(saved)) : null), [saved, toDraft]);
  const dirty = draft !== null && savedJson !== null && JSON.stringify(draft) !== savedJson;

  const reset = () => {
    if (saved) setDraft(toDraft(saved));
  };

  return { draft, setDraft, dirty, reset };
}
