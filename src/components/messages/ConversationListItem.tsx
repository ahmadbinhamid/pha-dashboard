import { Badge } from "@/components/ui/Badge";
import { CONVERSATION_STATUS_BADGE } from "@/config/chat";
import { formatRelativeTime } from "@/utils/formatRelativeTime";
import { cn } from "@/utils/cn";
import type { ConversationSummary } from "@/types/chat";

interface ConversationListItemProps {
  conversation: ConversationSummary;
  selected: boolean;
  onSelect: (id: string) => void;
}

export function ConversationListItem({ conversation, selected, onSelect }: ConversationListItemProps) {
  const { customer, status, unread_by_staff: unread, assigned_to: assignee } = conversation;
  const badge = CONVERSATION_STATUS_BADGE[status];
  const who = customer.name || customer.email || "Website visitor";

  return (
    <button
      type="button"
      onClick={() => onSelect(conversation._id)}
      aria-current={selected ? "true" : undefined}
      className={cn(
        "flex w-full flex-col gap-1 border-b border-border px-4 py-3 text-left transition-colors",
        "hover:bg-bg-2 focus-visible:bg-bg-2 focus-visible:outline-none",
        selected && "bg-accent/5",
      )}
    >
      <div className="flex items-baseline justify-between gap-2">
        <span className={cn("truncate text-sm", unread ? "font-semibold text-fg" : "font-medium text-fg/85")}>{who}</span>
        <span className="shrink-0 text-2xs text-fg/40">{formatRelativeTime(conversation.last_message_at)}</span>
      </div>
      <div className="flex items-center gap-2">
        <p className={cn("min-w-0 flex-1 truncate text-xs", unread ? "text-fg/80" : "text-fg/55")}>
          {conversation.last_sender === "staff" ? "You: " : ""}
          {conversation.last_message_preview}
        </p>
        {unread > 0 && (
          <span className="flex h-4 min-w-4 shrink-0 items-center justify-center rounded-full bg-accent px-1 text-3xs font-semibold leading-none text-accent-fg">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </div>
      <div className="flex items-center gap-1.5">
        <Badge variant={badge.variant} className="px-2 py-0.5 text-2xs">
          {badge.label}
        </Badge>
        <span className="truncate text-2xs text-fg/45">
          {assignee ? `${assignee.first_name} ${assignee.last_name}`.trim() : "Unassigned"}
        </span>
      </div>
    </button>
  );
}
