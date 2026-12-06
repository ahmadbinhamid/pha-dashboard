import { useSyncExternalStore } from "react";
import {
  getInstallPrompt,
  promptInstall,
  subscribeInstallPrompt,
} from "@/lib/pwa/installPrompt";

/** canInstall is false on Safari/Firefox and once the app is installed. */
export function useInstallPrompt() {
  const event = useSyncExternalStore(subscribeInstallPrompt, getInstallPrompt);
  return { canInstall: event !== null, install: promptInstall };
}
