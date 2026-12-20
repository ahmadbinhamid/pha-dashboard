import { useEffect, useRef } from "react";
import { MessageSquareText } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { ListSkeleton } from "@/components/ui/ListSkeleton";
import { ChatComposer } from "@/components/messages/ChatComposer";
import { ChatMessageBubble } from "@/components/messages/ChatMessageBubble";
import { ConversationHeader } from "@/components/messages/ConversationHeader";
import {
  useAddChatNote,
  useConversation,
  useConversationTyping,
  useMarkConversationRead,
  useSendStaffMessage,
} from "@/hooks/useChat";
import { useMyAccess } from "@/hooks/useMyAccess";
import { PERMISSIONS } from "@/config/permissions";
import { cn } from "@/utils/cn";

interface ConversationThreadProps {
  conversationId: string | null;
  onBack: () => void;
  onOpenChat: (id: string) => void;
  className?: string;
}

export function ConversationThread({ conversationId, onBack, onOpenChat, className }: ConversationThreadProps) {
  const { data, isLoading, error } = useConversation(conversationId);
  const thread = data?.data;
  const send = useSendStaffMessage(conversationId ?? "");
  const addNote = useAddChatNote(conversationId ?? "");
  const { visitorTyping, setTyping } = useConversationTyping(conversationId);
  const { can } = useMyAccess();
  const endRef = useRef<HTMLDivElement>(null);
  const count = thread?.messages.length ?? 0;

  useMarkConversationRead(conversationId, thread?.conversation.unread_by_staff ?? 0);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [count, visitorTyping, conversationId]);

  if (!conversationId) {
    return (
      <Card className={cn("flex items-center justify-center", className)}>
        <EmptyState icon={MessageSquareText} title="Pick a conversation" description="Choose a chat on the left to read and reply." />
      </Card>
    );
  }

  if (isLoading || !thread) {
    return (
      <Card className={className}>
        {error ? (
          <EmptyState icon={MessageSquareText} title="Couldn't open this chat" description={(error as Error).message} />
        ) : (
          <ListSkeleton rows={5} />
        )}
      </Card>
    );
  }

  const { conversation, messages } = thread;
  const customerName = conversation.customer.name || "Customer";
  const canReply = can(PERMISSIONS.messages.reply);

  return (
    <Card className={cn("flex min-h-0 flex-col overflow-hidden", className)}>
      <ConversationHeader conversation={conversation} onBack={onBack} onOpenChat={onOpenChat} />
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4" aria-live="polite">
        {messages.map((m) => (
          <ChatMessageBubble key={m._id} message={m} customerName={customerName} />
        ))}
        {visitorTyping && <p className="text-2xs text-fg/45">{customerName} is typing…</p>}
        <div ref={endRef} />
      </div>
      {canReply ? (
        <ChatComposer
          key={conversation._id}
          onSend={(payload) => send.mutate(payload)}
          onNote={(body) => addNote.mutate(body)}
          onTyping={setTyping}
          sending={send.isPending || addNote.isPending}
          canShareStock={can(PERMISSIONS.messages.shareStock)}
          placeholder={conversation.status === "closed" ? "Reply to reopen this chat…" : undefined}
        />
      ) : (
        <p className="border-t border-border px-4 py-3 text-xs text-fg/50">You can read this chat but not reply.</p>
      )}
    </Card>
  );
}
