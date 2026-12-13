import { useCallback, useEffect, useRef, useState } from "react";

// Edits this close together (typing a word) undo as one step.
const MERGE_WINDOW_MS = 600;
const MAX_STEPS = 100;

interface UndoHistoryOptions<T> {
  value: T;
  onChange: (value: T) => void;
  // Off while read-only, so shortcuts don't rewrite a locked design.
  enabled?: boolean;
}

/** Undo/redo for a controlled value; wraps onChange and adds ⌘Z / ⇧⌘Z. */
export function useUndoHistory<T>({ value, onChange, enabled = true }: UndoHistoryOptions<T>) {
  const [past, setPast] = useState<T[]>([]);
  const [future, setFuture] = useState<T[]>([]);
  const lastEdit = useRef(0);

  const change = useCallback(
    (next: T) => {
      const now = Date.now();
      if (now - lastEdit.current > MERGE_WINDOW_MS) setPast((p) => [...p.slice(-(MAX_STEPS - 1)), value]);
      lastEdit.current = now;
      setFuture([]);
      onChange(next);
    },
    [value, onChange],
  );

  const undo = useCallback(() => {
    if (!past.length) return;
    setPast((p) => p.slice(0, -1));
    setFuture((f) => [value, ...f]);
    lastEdit.current = 0;
    onChange(past[past.length - 1]);
  }, [past, value, onChange]);

  const redo = useCallback(() => {
    if (!future.length) return;
    setFuture((f) => f.slice(1));
    setPast((p) => [...p, value]);
    lastEdit.current = 0;
    onChange(future[0]);
  }, [future, value, onChange]);

  useEffect(() => {
    if (!enabled) return;
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== "z") return;
      // Text fields keep their own undo, so typing isn't hijacked.
      const target = e.target as HTMLElement | null;
      if (target?.closest("input, textarea, [contenteditable='true']")) return;
      e.preventDefault();
      if (e.shiftKey) redo();
      else undo();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [enabled, undo, redo]);

  return { change, undo, redo, canUndo: past.length > 0, canRedo: future.length > 0 };
}
