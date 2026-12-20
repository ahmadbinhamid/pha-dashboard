import { ArrowLeft, Mail, Phone } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import Link from "@/components/ui/Link";
import { SingleSelect } from "@/components/ui/SingleSelect";
import { ConversationOwner } from "@/components/messages/ConversationOwner";
import { PreviousChats } from "@/components/messages/PreviousChats";
import { useUpdateConversation } from "@/hooks/useChat";
import { useMyAccess } from "@/hooks/useMyAccess";
import { PERMISSIONS } from "@/config/permissions";
import { CHAT_TOPIC_LABEL, CLOSED_INACTIVE_BADGE, CONVERSATION_STATUS_OPTIONS } from "@/config/chat";
import { customerLabel } from "@/lib/chat/conversation";
import { formatRelativeTime } from "@/utils/formatRelativeTime";
import type { ConversationSummary, ConversationUpdate } from "@/types/chat";

interface ConversationHeaderProps {
  conversation: ConversationSummary;
  // Narrow screens show one pane at a time, so the thread needs a way back.
  onBack: () => void;
  onOpenChat: (id: string) => void;
}

export function ConversationHeader({ conversation, onBack, onOpenChat }: ConversationHeaderProps) {
  const { customer, topic, page_url: pageUrl } = conversation;
  const { can } = useMyAccess();
  const update = useUpdateConversation(conversation._id);
  const canReply = can(PERMISSIONS.messages.reply);

  const closedInactive = conversation.status === "closed" && conversation.close_reason === "inactive";

  return (
    <div className="flex flex-wrap items-start gap-3 border-b border-border px-4 py-3">
      <Button variant="ghost" size="icon" className="h-9 w-9 lg:hidden" onClick={onBack} aria-label="Back to conversations">
        <ArrowLeft className="h-4 w-4" />
      </Button>
      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 items-center gap-2">
          <p className="truncate text-sm font-semibold text-fg">{customerLabel(customer)}</p>
          {closedInactive && (
            <Badge variant={CLOSED_INACTIVE_BADGE.variant} className="shrink-0 px-2 py-0.5 text-2xs">
              {CLOSED_INACTIVE_BADGE.label}
            </Badge>
          )}
        </div>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-fg/55">
          {customer.email && (
            <Link href={`mailto:${customer.email}`} className="inline-flex items-center gap-1 hover:text-fg">
              <Mail className="h-3 w-3" />
              {customer.email}
            </Link>
          )}
          {customer.phone && (
            <Link href={`tel:${customer.phone}`} className="inline-flex items-center gap-1 hover:text-fg">
              <Phone className="h-3 w-3" />
              {customer.phone}
            </Link>
          )}
          {topic && <span>{CHAT_TOPIC_LABEL[topic]}</span>}
          {pageUrl && <span className="truncate">Started on {pageUrl}</span>}
          {closedInactive && conversation.closed_at && (
            <span>Closed for inactivity {formatRelativeTime(conversation.closed_at)}</span>
          )}
        </div>
      </div>
      <div className="flex items-center gap-2 max-sm:w-full max-sm:flex-wrap sm:shrink-0">
        <PreviousChats conversation={conversation} onOpenChat={onOpenChat} />
        <SingleSelect
          size="sm"
          options={CONVERSATION_STATUS_OPTIONS}
          value={conversation.status === "bot" ? "" : conversation.status}
          placeholder="With assistant"
          onChange={(v) => update.mutate({ status: v as ConversationUpdate["status"] })}
          disabled={!canReply || update.isPending}
          aria-label="Conversation status"
          className="w-44"
        />
        <ConversationOwner conversation={conversation} onLostAccess={onBack} />
      </div>
    </div>
  );
}
