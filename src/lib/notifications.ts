import type { AppNotification } from "@/types/notification";

type NotificationTarget = Pick<AppNotification, "type" | "data">;

/** Dashboard page a notification opens; mirrors the server's alertUrl. */
export function notificationHref({ type, data }: NotificationTarget) {
  if ("conversation_id" in data) return `/messages?c=${data.conversation_id}`;
  return type === "payment.review" ? "/payments" : `/orders/${data.order_id}`;
}

/** The chat this alert is about is already on screen. */
export function isViewingChat({ data }: NotificationTarget) {
  return (
    "conversation_id" in data &&
    document.visibilityState === "visible" &&
    window.location.pathname === "/messages" &&
    new URLSearchParams(window.location.search).get("c") === data.conversation_id
  );
}
