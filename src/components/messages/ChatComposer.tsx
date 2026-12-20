import { useState } from "react";
import { Link2, SendHorizontal } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";
import { LinkStockModal } from "@/components/messages/LinkStockModal";
import { SelectedStockChips } from "@/components/messages/SelectedStockChips";
import { CHAT_MESSAGE_MAX, CHAT_STOCK_LINKS_MAX } from "@/config/chat";
import type { ChatStockResult, StaffMessagePayload } from "@/types/chat";

interface ChatComposerProps {
  onSend: (payload: StaffMessagePayload) => void;
  onTyping: (typing: boolean) => void;
  sending: boolean;
  disabled?: boolean;
  placeholder?: string;
  canShareStock: boolean;
}

/** Enter sends, Shift+Enter breaks the line, as in most chat tools. */
export function ChatComposer({ onSend, onTyping, sending, disabled, placeholder, canShareStock }: ChatComposerProps) {
  const [draft, setDraft] = useState("");
  const [stock, setStock] = useState<ChatStockResult[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const text = draft.trim();
  const canSend = Boolean(text || stock.length) && !sending && !disabled;

  function send() {
    if (!canSend) return;
    onSend({ body: text, product_ids: stock.map((s) => s._id) });
    onTyping(false);
    setDraft("");
    setStock([]);
  }

  function addStock(items: ChatStockResult[]) {
    setStock((prev) => {
      const ids = new Set(prev.map((p) => p._id));
      return [...prev, ...items.filter((i) => !ids.has(i._id))].slice(0, CHAT_STOCK_LINKS_MAX);
    });
  }

  return (
    <div className="border-t border-border">
      {stock.length > 0 && (
        <SelectedStockChips items={stock} onRemove={(id) => setStock((prev) => prev.filter((s) => s._id !== id))} />
      )}
      <div className="flex items-end gap-2 p-3">
        {canShareStock && (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            className="shrink-0"
            disabled={disabled || stock.length >= CHAT_STOCK_LINKS_MAX}
            onClick={() => setPickerOpen(true)}
          >
            <Link2 className="h-4 w-4" />
            <span className="max-sm:sr-only">Add Link Stock</span>
          </Button>
        )}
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
        <Button type="button" size="icon" onClick={send} disabled={!canSend} aria-label="Send reply">
          <SendHorizontal className="h-4 w-4" />
        </Button>
      </div>
      <LinkStockModal
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        attachedIds={stock.map((s) => s._id)}
        remaining={CHAT_STOCK_LINKS_MAX - stock.length}
        onAdd={addStock}
      />
    </div>
  );
}
