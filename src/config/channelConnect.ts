import type { ChannelConnectionStatus } from "@/types/channel";
import type { ChannelStatusDisplay } from "@/types/channelConnect";

// Connect-card badge per connection status; platforms may override entries.
export const CHANNEL_STATUS_DISPLAY: Record<ChannelConnectionStatus, ChannelStatusDisplay> = {
  connected: { variant: "ok", label: "Connected" },
  degraded: { variant: "warn", label: "Sync paused — repeated errors" },
  error: { variant: "danger", label: "Connection error" },
  disconnected: { variant: "muted", label: "Not connected" },
  pending: { variant: "warn", label: "Choose a Merchant Center account to finish connecting" },
};

// Callback value meaning the sign-in is approved but not yet stored.
export const CHANNEL_CONNECT_FINISH = "finish";

// Failure `reason` codes every platform shares.
export const CHANNEL_CONNECT_ERROR_TEXT: Record<string, string> = {
  state_expired: "That sign-in took too long and expired. Please start it again.",
  wrong_session: "That sign-in was started by someone else or in another store, so nothing was connected. Please start it again from here.",
};

export const CHANNEL_NEEDS_ATTENTION_LABEL = "Needs attention";
export const CHANNEL_UNAVAILABLE_LABEL = "Unavailable";
export const CHANNEL_COMING_SOON_LABEL = "Coming soon";
