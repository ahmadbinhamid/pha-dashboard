import { useState } from "react";
import { History } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Sheet, SheetBody, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/Sheet";
import { ConversationListItem } from "@/components/messages/ConversationListItem";
import { usePreviousConversations } from "@/hooks/useChat";
import { customerLabel } from "@/lib/chat/conversation";
import type { ConversationSummary } from "@/types/chat";

interface PreviousChatsProps {
  conversation: ConversationSummary;
  onOpenChat: (id: string) => void;
}

/** The same customer's other chats; hidden when this is their only one. */
export function PreviousChats({ conversation, onOpenChat }: PreviousChatsProps) {
  const [open, setOpen] = useState(false);
  const previous = usePreviousConversations(conversation);
  if (!previous.length) return null;

  return (
    <>
      <Button variant="secondary" size="sm" onClick={() => setOpen(true)} aria-label={`Other chats (${previous.length})`}>
        <History className="h-4 w-4 text-fg/55" />
        <span className="tabular-nums">{previous.length}</span>
        <span className="max-xl:sr-only">other {previous.length === 1 ? "chat" : "chats"}</span>
      </Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent aria-describedby={undefined}>
          <SheetHeader>
            <SheetTitle className="pr-8">Other chats with {customerLabel(conversation.customer)}</SheetTitle>
          </SheetHeader>
          <SheetBody className="p-0">
            {previous.map((c) => (
              <ConversationListItem
                key={c._id}
                conversation={c}
                selected={false}
                onSelect={(id) => {
                  setOpen(false);
                  onOpenChat(id);
                }}
              />
            ))}
          </SheetBody>
        </SheetContent>
      </Sheet>
    </>
  );
}
