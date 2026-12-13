import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useAppSocket } from "@/context/socket";
import { REALTIME_EVENT } from "@/config/realtime";

// Lists and figures any order change can move; only mounted ones refetch.
const ORDER_LIST_KEYS = [["orders"], ["payments"], ["dashboard"]];
const ORDER_DETAIL_KEYS = ["order", "order-refundable", "order-refunds"];

/** Refetches open order screens when an order changes on the server. */
export function useOrderRealtime() {
  const socket = useAppSocket();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!socket) return;
    const refresh = (keys: string[][]) =>
      keys.forEach((queryKey) => void queryClient.invalidateQueries({ queryKey }));
    const onUpdated = ({ order_id: id }: { order_id: string }) =>
      refresh([...ORDER_DETAIL_KEYS.map((key) => [key, id]), ...ORDER_LIST_KEYS]);
    // Events sent while offline are gone, so refetch whatever is open.
    const onReconnect = () => refresh([...ORDER_DETAIL_KEYS.map((key) => [key]), ...ORDER_LIST_KEYS]);

    socket.on(REALTIME_EVENT.ORDER_UPDATED, onUpdated);
    socket.io.on("reconnect", onReconnect);
    return () => {
      socket.off(REALTIME_EVENT.ORDER_UPDATED, onUpdated);
      socket.io.off("reconnect", onReconnect);
    };
  }, [socket, queryClient]);
}
