// A tenant's own Mailjet account, mirroring server/src/services/mailjet.

import type { ConnectionStatus } from "@/types/tenantSettings";

export type MailjetSenderStatus = "none" | "pending" | "active";

// Never carries the secret key; only the last four of the API key.
export interface MailjetStatus {
  connected: boolean;
  connection_status: ConnectionStatus;
  sender_status: MailjetSenderStatus;
  api_key_hint?: string | null;
  account_email?: string | null;
  connected_at?: string | null;
  last_error?: string | null;
  sender_email?: string | null;
  sender_name?: string | null;
  webhook_registered?: boolean;
  webhook_error?: string | null;
}

export interface ConnectMailjetPayload {
  api_key: string;
  secret_key: string;
}

export interface MailjetSenderPayload {
  email: string;
  name: string;
}
