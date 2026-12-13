import { ArrowLeft, Mail, Phone } from "lucide-react";
import { Button } from "@/components/ui/Button";
import Link from "@/components/ui/Link";
import { SingleSelect } from "@/components/ui/SingleSelect";
import { useChatAssignees, useUpdateConversation } from "@/hooks/useChat";
import { useMyAccess } from "@/hooks/useMyAccess";
import { PERMISSIONS } from "@/config/permissions";
import { CHAT_TOPIC_LABEL, CONVERSATION_STATUS_OPTIONS } from "@/config/chat";
import type { ConversationSummary, ConversationUpdate } from "@/types/chat";

interface ConversationHeaderProps {
  conversation: ConversationSummary;
  // Narrow screens show one pane at a time, so the thread needs a way back.
  onBack?: () => void;
}

const UNASSIGNED = "";

export function ConversationHeader({ conversation, onBack }: ConversationHeaderProps) {
  const { customer, topic, page_url: pageUrl } = conversation;
  const { can } = useMyAccess();
  const assignees = useChatAssignees();
  const update = useUpdateConversation(conversation._id);
  const canReply = can(PERMISSIONS.messages.reply);
  const canAssign = can(PERMISSIONS.messages.assign);

  const assigneeOptions = [
    { value: UNASSIGNED, label: "Unassigned" },
    ...assignees.map((a) => ({ value: a._id, label: a.name })),
  ];
  const save = (payload: ConversationUpdate) => update.mutate(payload);

  return (
    <div className="flex flex-wrap items-start gap-3 border-b border-border px-4 py-3">
      {onBack && (
        <Button variant="ghost" size="icon" className="h-9 w-9 lg:hidden" onClick={onBack} aria-label="Back to conversations">
          <ArrowLeft className="h-4 w-4" />
        </Button>
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-fg">{customer.name || customer.email || "Website visitor"}</p>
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
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <SingleSelect
          size="sm"
          options={CONVERSATION_STATUS_OPTIONS}
          value={conversation.status === "bot" ? "" : conversation.status}
          placeholder="With assistant"
          onChange={(v) => save({ status: v as ConversationUpdate["status"] })}
          disabled={!canReply || update.isPending}
          aria-label="Conversation status"
          className="w-44"
        />
        <SingleSelect
          size="sm"
          options={assigneeOptions}
          value={conversation.assigned_to?._id ?? UNASSIGNED}
          onChange={(v) => save({ assigned_to: v || null })}
          disabled={!canAssign || update.isPending}
          aria-label="Assigned to"
          className="w-44"
        />
      </div>
    </div>
  );
}
