import { useState } from "react";
import { SendHorizontal } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";
import { CHAT_MESSAGE_MAX } from "@/config/chat";

interface ChatComposerProps {
  onSend: (body: string) => void;
  onTyping: (typing: boolean) => void;
  sending: boolean;
  disabled?: boolean;
  placeholder?: string;
}

/** Enter sends, Shift+Enter breaks the line, as in most chat tools. */
export function ChatComposer({ onSend, onTyping, sending, disabled, placeholder }: ChatComposerProps) {
  const [draft, setDraft] = useState("");
  const text = draft.trim();

  function send() {
    if (!text || sending) return;
    onSend(text);
    onTyping(false);
    setDraft("");
  }

  return (
    <div className="flex items-end gap-2 border-t border-border p-3">
      <Textarea
        size="sm"
        rows={2}
        value={draft}
        maxLength={CHAT_MESSAGE_MAX}
        disabled={disabled}
        placeholder={placeholder ?? "Write a reply…"}
        aria-label="Reply"
        className="min-h-0 flex-1 resize-none"
        onChange={(e) => {
          setDraft(e.target.value);
          onTyping(Boolean(e.target.value));
        }}
        onBlur={() => onTyping(false)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            send();
          }
        }}
      />
      <Button type="button" size="icon" onClick={send} disabled={disabled || !text || sending} aria-label="Send reply">
        <SendHorizontal className="h-4 w-4" />
      </Button>
    </div>
  );
}
