import { ChatStockLinks } from "@/components/messages/ChatStockLinks";
import { cn } from "@/utils/cn";
import type { ChatMessage } from "@/types/chat";

interface ChatMessageBubbleProps {
  message: ChatMessage;
  customerName: string;
}

const timeOf = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

/** Staff lines sit right (our side); customer and greeter lines sit left. */
export function ChatMessageBubble({ message, customerName }: ChatMessageBubbleProps) {
  if (message.sender === "system") {
    return <p className="py-1 text-center text-2xs text-fg/45">{message.body}</p>;
  }
  const mine = message.sender === "staff";
  const author =
    message.sender === "staff" ? (message.author_name ?? "Staff") : message.sender === "bot" ? "Assistant" : customerName;

  return (
    <div className={cn("flex flex-col gap-0.5", mine ? "items-end" : "items-start")}>
      <span className="px-1 text-2xs text-fg/45">
        {author} · {timeOf(message.created_at)}
      </span>
      <div
        className={cn(
          "max-w-[80%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 text-sm",
          mine && "rounded-br-md bg-accent text-accent-fg",
          message.sender === "visitor" && "rounded-bl-md bg-muted text-fg",
          message.sender === "bot" && "rounded-bl-md bg-bg-2 text-fg/75 ring-1 ring-inset ring-border",
        )}
      >
        {message.body}
      </div>
      {message.links?.length ? <ChatStockLinks links={message.links} align={mine ? "end" : "start"} /> : null}
    </div>
  );
}
