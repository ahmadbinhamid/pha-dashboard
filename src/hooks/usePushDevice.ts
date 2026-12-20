import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/context";
import { getPushConfig, registerPushDevice, removePushDevice } from "@/lib/api/push";
import { isImpersonating } from "@/lib/api/client";
import {
  clearPushSubscription,
  ensurePushSubscription,
  getPushSubscription,
  getPushSupport,
  toDevicePayload,
  waitForServiceWorker,
} from "@/lib/pwa/pushSubscription";
import type { PushDeviceStatus } from "@/types/push";

const PUSH_DEVICE_QUERY_KEY = ["push-device"] as const;

async function readStatus(): Promise<{ status: PushDeviceStatus; publicKey: string | null }> {
  const support = getPushSupport();
  if (support !== "supported") return { status: support, publicKey: null };
  const { data } = await getPushConfig();
  if (!data.enabled) return { status: "unavailable", publicKey: null };
  if (!(await waitForServiceWorker())) return { status: "not-ready", publicKey: null };
  if (Notification.permission === "denied") return { status: "blocked", publicKey: data.public_key };
  return { status: (await getPushSubscription()) ? "on" : "off", publicKey: data.public_key };
}

/** Push alerts on this browser: current state and the on/off toggle. */
export function usePushDevice() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data, isLoading } = useQuery({ queryKey: PUSH_DEVICE_QUERY_KEY, queryFn: readStatus, staleTime: 0 });

  const mutation = useMutation({
    mutationFn: async (on: boolean) => {
      if (!on) {
        const subscription = await getPushSubscription();
        if (subscription) await removePushDevice(subscription.endpoint);
        await clearPushSubscription();
        return;
      }
      // The device would belong to the super admin, not this organisation.
      if (isImpersonating()) throw new Error("Not available while impersonating a dealer");
      // First, while the click still counts as a user gesture.
      if ((await Notification.requestPermission()) !== "granted") return;
      if (!data?.publicKey) return;
      const subscription = await ensurePushSubscription(data.publicKey);
      try {
        await registerPushDevice(toDevicePayload(subscription));
      } catch (err) {
        // Otherwise the switch would read "on" with no server behind it.
        await clearPushSubscription();
        throw err;
      }
    },
    onError: (err: Error) =>
      toast({ title: "Couldn't change push notifications", description: err.message, tone: "danger" }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: PUSH_DEVICE_QUERY_KEY }),
  });

  return { status: data?.status, isLoading, toggle: mutation.mutate, isSaving: mutation.isPending };
}

/** On load: renews this device and ties it to whoever is signed in now. */
export function usePushDeviceSync() {
  useEffect(() => {
    async function sync() {
      if (isImpersonating()) return;
      if (!(await getPushSubscription()) || Notification.permission !== "granted") return;
      const { data } = await getPushConfig();
      if (!data.public_key) return;
      await registerPushDevice(toDevicePayload(await ensurePushSubscription(data.public_key)));
    }
    // Background upkeep: a failure just waits for the next load.
    sync().catch(() => {});
  }, []);
}
