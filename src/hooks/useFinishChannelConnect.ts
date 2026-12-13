import { useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { finishChannelConnect } from "@/lib/api/channels";
import { CHANNEL_CONNECT_FINISH } from "@/config/channelConnect";

interface FinishError extends Error {
  reason?: string;
}

/** Finishes a marketplace sign-in as this user, once, from the URL's hash. */
export function useFinishChannelConnect(platform: string, callbackParam: string, callbackResult: string | null) {
  const { pathname, hash } = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  // The code works once, and StrictMode runs effects twice.
  const started = useRef(false);

  const land = (params: Record<string, string>) =>
    void navigate(`${pathname}?${new URLSearchParams(params).toString()}`, { replace: true });

  const { mutate } = useMutation({
    mutationFn: (payload: { code: string; state: string }) => finishChannelConnect(platform, payload),
    onSuccess: async ({ data }) => {
      await queryClient.invalidateQueries({ queryKey: ["channels"] });
      land({ [callbackParam]: data.result });
    },
    onError: (err: FinishError) => land({ [callbackParam]: "error", reason: err.reason ?? "exchange_failed" }),
  });

  const finishing = callbackResult === CHANNEL_CONNECT_FINISH;

  useEffect(() => {
    if (!finishing || started.current) return;
    started.current = true;
    const returned = new URLSearchParams(hash.slice(1));
    mutate({ code: returned.get("code") ?? "", state: returned.get("state") ?? "" });
  }, [finishing, hash, mutate]);

  return finishing;
}
