import { useState } from "react";
import { Link2, SendHorizontal, StickyNote } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";
import { LinkStockModal } from "@/components/messages/LinkStockModal";
import { SelectedStockChips } from "@/components/messages/SelectedStockChips";
import { CHAT_MESSAGE_MAX, CHAT_STOCK_LINKS_MAX } from "@/config/chat";
import { cn } from "@/utils/cn";
import type { ChatStockResult, StaffMessagePayload } from "@/types/chat";

interface ChatComposerProps {
  onSend: (payload: StaffMessagePayload) => void;
  // Internal notes go to the team only, never to the customer.
  onNote: (body: string) => void;
  onTyping: (typing: boolean) => void;
  sending: boolean;
  disabled?: boolean;
  placeholder?: string;
  canShareStock: boolean;
}

/** Enter sends, Shift+Enter breaks the line, as in most chat tools. */
export function ChatComposer({ onSend, onNote, onTyping, sending, disabled, placeholder, canShareStock }: ChatComposerProps) {
  const [draft, setDraft] = useState("");
  const [stock, setStock] = useState<ChatStockResult[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [asNote, setAsNote] = useState(false);
  const text = draft.trim();
  const canSend = Boolean(text || (stock.length && !asNote)) && !sending && !disabled;

  function send() {
    if (!canSend) return;
    setDraft("");
    if (asNote) return onNote(text);
    onSend({ body: text, product_ids: stock.map((s) => s._id) });
    onTyping(false);
    setStock([]);
  }

  function toggleNote() {
    onTyping(false);
    setAsNote((on) => !on);
  }

  function addStock(items: ChatStockResult[]) {
    setStock((prev) => {
      const ids = new Set(prev.map((p) => p._id));
      return [...prev, ...items.filter((i) => !ids.has(i._id))].slice(0, CHAT_STOCK_LINKS_MAX);
    });
  }

  return (
    <div className="border-t border-border p-3">
      {/* The box owns the focus ring, so the field inside it has none. */}
      <div
        className={cn(
          "rounded-2xl border transition-shadow duration-150",
          asNote
            ? "border-warn/40 bg-tag-warn-bg focus-within:border-warn"
            : "border-border bg-bg-2/50 focus-within:border-accent focus-within:shadow-(--shadow-input-focus)",
        )}
      >
        {stock.length > 0 && !asNote && (
          <SelectedStockChips items={stock} onRemove={(id) => setStock((prev) => prev.filter((s) => s._id !== id))} />
        )}
        <Textarea
          variant="ghost"
          rows={1}
          value={draft}
          maxLength={CHAT_MESSAGE_MAX}
          disabled={disabled}
          placeholder={asNote ? "Write a note for your team…" : (placeholder ?? "Write a reply…")}
          aria-label={asNote ? "Internal note" : "Reply"}
          className="field-sizing-content max-h-40 min-h-10 resize-none border-0 px-4 pt-3 pb-1 hover:bg-transparent focus-visible:shadow-none"
          onChange={(e) => {
            setDraft(e.target.value);
            if (!asNote) onTyping(Boolean(e.target.value));
          }}
          onBlur={() => onTyping(false)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              send();
            }
          }}
        />
        <div className="flex items-center gap-1 px-2 pt-1 pb-2">
          {canShareStock && !asNote && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8 px-2 text-xs text-fg/70 hover:text-fg"
              disabled={disabled || stock.length >= CHAT_STOCK_LINKS_MAX}
              onClick={() => setPickerOpen(true)}
            >
              <Link2 className="h-4 w-4" />
              Add Link Stock
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-pressed={asNote}
            className={cn("h-8 px-2 text-xs text-fg/70 hover:text-fg", asNote && "text-tag-warn-fg hover:text-tag-warn-fg")}
            disabled={disabled}
            onClick={toggleNote}
          >
            <StickyNote className="h-4 w-4" />
            {asNote ? "Back to reply" : "Internal note"}
          </Button>
          <p className={cn("mr-2 ml-auto text-2xs text-fg/45", !asNote && "max-sm:hidden")}>
            {asNote ? "Only your team sees this" : "Enter to send, Shift+Enter for a new line"}
          </p>
          <Button
            type="button"
            size="icon"
            className={cn("h-8 w-8 shrink-0", !asNote && "max-sm:ml-auto")}
            onClick={send}
            disabled={!canSend}
            aria-label={asNote ? "Save note" : "Send reply"}
          >
            <SendHorizontal className="h-4 w-4" />
          </Button>
        </div>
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
