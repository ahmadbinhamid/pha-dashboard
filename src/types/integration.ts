// Overview state of one Settings → Integrations entry.

export type IntegrationStatus =
  | "connected"
  | "default"
  | "incomplete"
  | "not_started"
  | "not_connected"
  | "error"
  | "unavailable"
  | "unknown"
  | "coming_soon"
  | "loading";

export type IntegrationGroupId = "channels" | "storefront" | "operations";

export interface IntegrationState {
  status: IntegrationStatus;
  // One-line fact under the name, e.g. "Synced 5 min ago".
  note?: string;
}
