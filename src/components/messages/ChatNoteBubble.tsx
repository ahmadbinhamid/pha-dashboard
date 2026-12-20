import { StickyNote } from "lucide-react";
import { formatClock } from "@/lib/chat/conversation";
import type { ChatMessage } from "@/types/chat";

/** An internal note: staff only, so it looks nothing like a sent message. */
export function ChatNoteBubble({ message }: { message: ChatMessage }) {
  return (
    <div className="flex justify-end">
      <div className="max-w-[80%] rounded-2xl bg-tag-warn-bg px-3.5 py-2 text-tag-warn-fg">
        <p className="flex items-center gap-1.5 text-2xs font-semibold">
          <StickyNote className="h-3 w-3 shrink-0" />
          {message.note_for ? `Note for ${message.note_for}` : "Internal note"}
          <span className="font-normal opacity-80">
            {message.author_name ?? "Staff"} · {formatClock(message.created_at)}
          </span>
        </p>
        <p className="mt-1 text-sm break-words whitespace-pre-wrap">{message.body}</p>
      </div>
    </div>
  );
}
