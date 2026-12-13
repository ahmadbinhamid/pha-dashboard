// GET /push/config; public_key is null while push is switched off.
export interface PushConfig {
  enabled: boolean;
  public_key: string | null;
}

// PUT /push/device: the browser's own subscription, as toJSON() gives it.
export interface PushDevicePayload {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}

/** needs-install: iOS home screen only; not-ready: no service worker yet. */
export type PushDeviceStatus =
  | "unsupported"
  | "needs-install"
  | "unavailable"
  | "not-ready"
  | "blocked"
  | "off"
  | "on";
