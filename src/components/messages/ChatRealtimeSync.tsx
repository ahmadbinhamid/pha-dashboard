import { useChatRealtime } from "@/hooks/useChat";

/** Keeps chat caches and the nav badge live wherever the user is in the app. */
export function ChatRealtimeSync() {
  useChatRealtime();
  return null;
}
