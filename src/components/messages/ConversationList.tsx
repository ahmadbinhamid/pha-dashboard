import { useState } from "react";
import { MessagesSquare, Search } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { ListSkeleton } from "@/components/ui/ListSkeleton";
import { Pagination } from "@/components/ui/Pagination";
import { SingleSelect } from "@/components/ui/SingleSelect";
import { ConversationListItem } from "@/components/messages/ConversationListItem";
import { useConversations } from "@/hooks/useChat";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import {
  CHAT_PAGE_SIZE,
  CONVERSATION_ASSIGNED_FILTER_OPTIONS,
  CONVERSATION_STATUS_FILTER_OPTIONS,
} from "@/config/chat";
import { SEARCH_DEBOUNCE_MS } from "@/config/pagination";
import { cn } from "@/utils/cn";
import type { ConversationAssignedFilter, ConversationStatusFilter } from "@/types/chat";

interface ConversationListProps {
  selectedId: string | null;
  onSelect: (id: string) => void;
  className?: string;
}

export function ConversationList({ selectedId, onSelect, className }: ConversationListProps) {
  const [input, setInput] = useState("");
  const [status, setStatus] = useState<ConversationStatusFilter>("active");
  const [assigned, setAssigned] = useState<ConversationAssignedFilter | "">("");
  const [page, setPage] = useState(1);
  const search = useDebouncedValue(input.trim(), SEARCH_DEBOUNCE_MS);

  const { data, isLoading } = useConversations({
    page,
    limit: CHAT_PAGE_SIZE,
    status,
    assigned: assigned || undefined,
    search: search || undefined,
  });
  const result = data?.data;

  const resetting = <T,>(set: (v: T) => void) => (v: T) => {
    set(v);
    setPage(1);
  };

  return (
    <Card className={cn("flex min-h-0 flex-col overflow-hidden", className)}>
      <div className="space-y-2 border-b border-border p-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg/40" />
          <Input
            placeholder="Search name, email or message…"
            value={input}
            onChange={(e) => resetting(setInput)(e.target.value)}
            className="pl-9"
            aria-label="Search conversations"
          />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <SingleSelect
            size="sm"
            options={CONVERSATION_STATUS_FILTER_OPTIONS}
            value={status}
            onChange={(v) => resetting(setStatus)(v as ConversationStatusFilter)}
            aria-label="Filter by status"
          />
          <SingleSelect
            size="sm"
            options={CONVERSATION_ASSIGNED_FILTER_OPTIONS}
            value={assigned}
            onChange={(v) => resetting(setAssigned)(v as ConversationAssignedFilter | "")}
            placeholder="Anyone"
            aria-label="Filter by assignee"
          />
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {isLoading ? (
          <ListSkeleton rows={6} />
        ) : !result?.items.length ? (
          <EmptyState
            icon={MessagesSquare}
            title={search ? "No matching conversations" : "No conversations here"}
            description="Chats from your website show up here as shoppers start them."
          />
        ) : (
          result.items.map((c) => (
            <ConversationListItem key={c._id} conversation={c} selected={c._id === selectedId} onSelect={onSelect} />
          ))
        )}
      </div>

      {result && result.totalPages > 1 && (
        <Pagination
          className="border-t border-border px-3 py-2"
          currentPage={page}
          totalPages={result.totalPages}
          onPageChange={setPage}
        />
      )}
    </Card>
  );
}
