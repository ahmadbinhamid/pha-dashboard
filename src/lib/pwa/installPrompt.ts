import type { BeforeInstallPromptEvent } from "@/types/pwa";

// Module scope: the event can fire before any React component mounts.
let deferred: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();

function setDeferred(next: BeforeInstallPromptEvent | null) {
  deferred = next;
  listeners.forEach((fn) => fn());
}

window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  setDeferred(e as BeforeInstallPromptEvent);
});
window.addEventListener("appinstalled", () => setDeferred(null));

export function subscribeInstallPrompt(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function getInstallPrompt() {
  return deferred;
}

/** Shows the browser's install dialog; the event is single-use either way. */
export async function promptInstall() {
  const event = deferred;
  if (!event) return false;
  setDeferred(null);
  await event.prompt();
  const { outcome } = await event.userChoice;
  return outcome === "accepted";
}
