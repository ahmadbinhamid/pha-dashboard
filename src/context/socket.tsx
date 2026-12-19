import { createContext, useContext, useEffect, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";
import { useQueryClient } from "@tanstack/react-query";
import { getToken, isImpersonating } from "@/lib/api/client";
import { useAuth } from "@/context/auth";
import { useToast } from "@/context/toast";
import { useNotificationPreferences } from "@/hooks/useNotificationPreferences";
import { NOTIFICATIONS_QUERY_KEY } from "@/hooks/useNotifications";
import { useMyAccess } from "@/hooks/useMyAccess";
import { REALTIME_EVENT } from "@/config/realtime";
import { markConversationRead } from "@/lib/api/chat";
import { isViewingChat } from "@/lib/notifications";
import type { AppNotification, NotificationType } from "@/types/notification";

// Socket.IO wants the bare origin; the base resolves a relative (prod) URL.
function wsOrigin() {
  const apiUrl = import.meta.env.VITE_API_URL ?? "http://localhost:7000/api/v1";
  try {
    return new URL(apiUrl, window.location.origin).origin;
  } catch {
    // A malformed env value must not crash the app; the socket just won't connect.
    return window.location.origin;
  }
}

type NotificationPushPayload = Pick<AppNotification, "type" | "title" | "message" | "data">;

type ToastTone = "default" | "success" | "warning";
const TOAST_TONE: Partial<Record<NotificationType, ToastTone>> = {
  "order.paid": "success",
  "order.overdue": "warning",
  "payment.review": "warning",
};

const SocketContext = createContext<Socket | null>(null);

/** The signed-in user's live socket, or null while signed out or connecting. */
export function useAppSocket() {
  return useContext(SocketContext);
}

// Live bell updates on "notification:new"; also shared with the chat inbox.
export function NotificationSocketProvider({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { preferences } = useNotificationPreferences({ enabled: isAuthenticated });
  const { tenantId } = useMyAccess({ enabled: isAuthenticated });
  // A ref, so flipping the pop-up setting doesn't reconnect the socket.
  const showToastsRef = useRef(true);
  showToastsRef.current = preferences?.show_toasts ?? true;
  const [socket, setSocket] = useState<Socket | null>(null);

  useEffect(() => {
    if (!isAuthenticated) return;

    // Impersonation tokens are anonymous to the socket server; don't connect.
    if (!getToken() || isImpersonating()) return;

    // A function, so a reconnect sends the current token, not the first one.
    const socket = io(wsOrigin(), { auth: (send) => send({ token: getToken() }) });
    setSocket(socket);

    const refreshFeed = () => void queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_QUERY_KEY });

    socket.on(REALTIME_EVENT.NOTIFICATION, (payload: NotificationPushPayload) => {
      if ("conversation_id" in payload.data && isViewingChat(payload)) {
        // Already reading it, so it must not linger as unread in the bell.
        markConversationRead(payload.data.conversation_id).catch(() => {}).finally(refreshFeed);
        return;
      }
      refreshFeed();
      if (!showToastsRef.current) return;
      toast({
        title: payload.title,
        description: payload.message,
        tone: TOAST_TONE[payload.type] ?? "default",
      });
    });
    // The client never retries a server-side drop, e.g. after a role change.
    socket.on("disconnect", (reason) => {
      if (reason === "io server disconnect") socket.connect();
    });
    // Alerts sent while offline are only in the saved feed.
    socket.io.on("reconnect", refreshFeed);

    return () => {
      socket.disconnect();
      setSocket(null);
    };
  }, [isAuthenticated, queryClient, toast]);

  // Alerts are per store; rooms are per connection, so reconnects rejoin.
  useEffect(() => {
    if (!socket || !tenantId) return;
    const subscribe = () => socket.emit(REALTIME_EVENT.SUBSCRIBE, { tenantId });
    if (socket.connected) subscribe();
    socket.on("connect", subscribe);
    return () => {
      socket.off("connect", subscribe);
    };
  }, [socket, tenantId]);

  return <SocketContext.Provider value={socket}>{children}</SocketContext.Provider>;
}
