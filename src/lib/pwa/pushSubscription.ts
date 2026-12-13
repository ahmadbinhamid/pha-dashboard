import type { PushDevicePayload } from "@/types/push";

const WORKER_READY_MS = 8_000;

// iPadOS reports itself as a Mac, so touch points tell them apart.
const isIos = () =>
  /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.userAgent.includes("Mac") && navigator.maxTouchPoints > 1);

const isInstalled = () => window.matchMedia("(display-mode: standalone)").matches;

/** Whether this browser can do push at all, before asking permission. */
export function getPushSupport(): "supported" | "needs-install" | "unsupported" {
  if ("serviceWorker" in navigator && "PushManager" in window && "Notification" in window) return "supported";
  return isIos() && !isInstalled() ? "needs-install" : "unsupported";
}

/** VAPID keys are base64url; Safari only takes them as bytes. */
function toKeyBytes(key: string) {
  const base64 = key.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(key.length / 4) * 4, "=");
  return Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
}

function usesKey(subscription: PushSubscription, key: Uint8Array) {
  const current = subscription.options.applicationServerKey;
  if (!current) return true;
  const bytes = new Uint8Array(current);
  return bytes.length === key.length && bytes.every((b, i) => b === key[i]);
}

/** Waits for the service worker; false if none starts, e.g. it failed. */
export async function waitForServiceWorker() {
  // Dev has no generated worker, so run the push one alone: no caching.
  if (import.meta.env.DEV) await navigator.serviceWorker.register("/push-sw.js");
  // `ready` never settles without a worker, hence the time limit.
  const timeout = new Promise<null>((resolve) => setTimeout(() => resolve(null), WORKER_READY_MS));
  return Boolean(await Promise.race([navigator.serviceWorker.ready, timeout]));
}

export async function getPushSubscription() {
  if (getPushSupport() !== "supported") return null;
  const registration = await navigator.serviceWorker.getRegistration();
  return (await registration?.pushManager.getSubscription()) ?? null;
}

/** The device's subscription for this key, replacing one from an old key. */
export async function ensurePushSubscription(publicKey: string) {
  const registration = await navigator.serviceWorker.ready;
  const key = toKeyBytes(publicKey);
  const existing = await registration.pushManager.getSubscription();
  if (existing && usesKey(existing, key)) return existing;
  await existing?.unsubscribe();
  return registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
}

/** Stops alerts here; the server drops the dead device on its next send. */
export async function clearPushSubscription() {
  try {
    await (await getPushSubscription())?.unsubscribe();
  } catch {
    // Best effort: signing out must never fail on this.
  }
}

export const toDevicePayload = (subscription: PushSubscription) => subscription.toJSON() as PushDevicePayload;
