import { usePushDeviceSync } from "@/hooks/usePushDevice";
import { usePushNavigation } from "@/hooks/usePushNavigation";

/** Keeps this device's push registration current and opens tapped alerts. */
export function PushSync() {
  usePushDeviceSync();
  usePushNavigation();
  return null;
}
