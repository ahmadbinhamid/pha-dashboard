import { parseIsoDate, type DateRangeValue } from "@/utils/dateRange";
import type { ChatCustomer, ChatPerson } from "@/types/chat";

export const personName = (p: Pick<ChatPerson, "first_name" | "last_name">) => `${p.first_name} ${p.last_name}`.trim();

export const customerLabel = (c: ChatCustomer) => c.name || c.email || "Website visitor";

/** Local days as instants, end exclusive, for the closed-date filter. */
export function closedRangeParams({ from, to }: DateRangeValue) {
  if (!from || !to) return {};
  const end = parseIsoDate(to);
  end.setDate(end.getDate() + 1);
  return { from: parseIsoDate(from).toISOString(), to: end.toISOString() };
}

export const formatClock = (iso: string) =>
  new Date(iso).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
