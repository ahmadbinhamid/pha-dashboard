import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { PUSH_NAVIGATE_MESSAGE } from "@/config/realtime";

/** Opens a tapped push alert in this tab without reloading the app. */
export function usePushNavigation() {
  const navigate = useNavigate();
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    const onMessage = ({ data }: MessageEvent<{ type?: string; path?: string } | null>) => {
      if (data?.type === PUSH_NAVIGATE_MESSAGE && data.path) void navigate(data.path);
    };
    navigator.serviceWorker.addEventListener("message", onMessage);
    return () => navigator.serviceWorker.removeEventListener("message", onMessage);
  }, [navigate]);
}
