import { useCallback } from "react";
import { useToast } from "@/context";

/** Copies text and confirms with a toast, so row menus need no field. */
export function useCopyText() {
  const { toast } = useToast();
  return useCallback(
    async (text: string, label = "Copied") => {
      try {
        await navigator.clipboard.writeText(text);
        toast({ title: label, description: text, tone: "success" });
      } catch {
        toast({ title: "Couldn't copy", description: "Your browser blocked the clipboard.", tone: "danger" });
      }
    },
    [toast],
  );
}
