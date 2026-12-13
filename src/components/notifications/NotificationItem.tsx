import { Badge } from "@/components/ui/Badge";
import { OrderChannelBadge } from "@/components/orders/OrderChannelBadge";
import { ORDER_CHANNEL_STYLE } from "@/config/orderChannels";
import { formatCurrencyFromCents } from "@/utils/format";
import { formatRelativeTime } from "@/utils/formatRelativeTime";
import { cn } from "@/utils/cn";
import type { AppNotification } from "@/types/notification";

interface NotificationItemProps {
  notification: AppNotification;
  onSelect: (notification: AppNotification) => void;
}

/** Left border colour by what it needs, else the order's channel. */
function accentOf(notification: AppNotification) {
  if (notification.type === "chat.new") return "border-l-accent";
  if (notification.type === "order.overdue") return "border-l-danger";
  if (notification.type === "payment.review") return "border-l-warn";
  if (notification.type === "order.paid") return "border-l-ok";
  return ORDER_CHANNEL_STYLE[notification.data.channel]?.accent ?? "border-l-border";
}

/** Status chip for types that have one; new orders show their channel. */
function statusOf(notification: AppNotification): { label: string; variant: "ok" | "warn" | "danger" } | null {
  switch (notification.type) {
    case "order.overdue":
      return { label: "Overdue", variant: "danger" };
    case "payment.review":
      return { label: "Needs review", variant: "warn" };
    case "order.paid":
      return notification.data.amount_due > 0 ? { label: "Part paid", variant: "warn" } : { label: "Paid", variant: "ok" };
    default:
      return null;
  }
}

export function NotificationItem({ notification, onSelect }: NotificationItemProps) {
  const { title, message, read_at } = notification;
  const status = statusOf(notification);

  return (
    <button
      type="button"
      onClick={() => onSelect(notification)}
      className={cn(
        "flex w-full gap-3 border-l-2 px-3 py-2.5 text-left transition-colors hover:bg-bg-2",
        "focus-visible:bg-bg-2 focus-visible:outline-none",
        accentOf(notification),
        !read_at && "bg-accent/5",
      )}
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2">
          <span className={cn("truncate text-sm", read_at ? "font-medium text-fg/80" : "font-semibold text-fg")}>
            {title}
          </span>
          <span className="shrink-0 text-2xs text-fg/40">{formatRelativeTime(notification.created_at)}</span>
        </div>
        <p className="mt-0.5 line-clamp-2 text-xs text-fg/60">{message}</p>
        {notification.type !== "chat.new" && (
          <div className="mt-1.5 flex items-center gap-1.5">
            {status ? (
              <Badge variant={status.variant} className="px-2 py-0.5 text-2xs">
                {status.label}
              </Badge>
            ) : (
              notification.data.channel && (
                <OrderChannelBadge channel={notification.data.channel} className="px-2 py-0.5 text-2xs" />
              )
            )}
            <span className="text-xs font-medium tabular-nums text-fg/70">
              {formatCurrencyFromCents(notification.type === "order.paid" ? notification.data.amount_paid : notification.data.total)}
            </span>
          </div>
        )}
      </div>
      {!read_at && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-accent" aria-label="Unread" />}
    </button>
  );
}
