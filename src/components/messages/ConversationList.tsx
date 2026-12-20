import { MessagesSquare, Search } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { DateRangePicker } from "@/components/ui/DateRangePicker";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { ListSkeleton } from "@/components/ui/ListSkeleton";
import { Pagination } from "@/components/ui/Pagination";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { SingleSelect } from "@/components/ui/SingleSelect";
import { FilterGroup, type FilterGroupItem } from "@/components/shared/FilterGroup";
import { ConversationListItem } from "@/components/messages/ConversationListItem";
import { useAuth } from "@/context";
import { useChatAssignees, useConversations } from "@/hooks/useChat";
import { useListQuery } from "@/hooks/useListQuery";
import { useMyAccess } from "@/hooks/useMyAccess";
import {
  CHAT_PAGE_SIZE,
  CONVERSATION_ASSIGNED_FILTER_OPTIONS,
  CONVERSATION_VIEW_OPTIONS,
  CONVERSATION_VIEW_STATUSES,
} from "@/config/chat";
import { PERMISSIONS } from "@/config/permissions";
import { closedRangeParams } from "@/lib/chat/conversation";
import { cn } from "@/utils/cn";
import { toDateRange } from "@/utils/dateRange";
import type { ConversationStatusFilter, ConversationView } from "@/types/chat";

const DEFAULT_FILTERS: { view: ConversationView; status: ConversationStatusFilter | ""; assigned: string; from: string; to: string } = {
  view: "inbox",
  // Empty means the open view's own default.
  status: "",
  assigned: "",
  from: "",
  to: "",
};
const EMPTY_TEXT: Record<ConversationView, { title: string; description: string }> = {
  inbox: { title: "No conversations here", description: "Chats from your website show up here as shoppers start them." },
  history: { title: "No closed chats", description: "Chats move here once they're closed, so you can look back on them." },
};
const STATUS_OPTIONS = Object.values(CONVERSATION_VIEW_STATUSES).flat();

interface ConversationListProps {
  selectedId: string | null;
  onSelect: (id: string) => void;
  className?: string;
}

export function ConversationList({ selectedId, onSelect, className }: ConversationListProps) {
  const { user } = useAuth();
  const { can } = useMyAccess();
  const assignees = useChatAssignees();
  // Everyone else's chats are only listed for those allowed to see them.
  const teammates = can(PERMISSIONS.messages.viewAll) ? assignees.filter((a) => a._id !== user?._id) : [];
  const assignedOptions = [...CONVERSATION_ASSIGNED_FILTER_OPTIONS, ...teammates.map((a) => ({ value: a._id, label: a.name }))];
  const { input, setInput, search, filters, setFilters, page, setPage } = useListQuery(DEFAULT_FILTERS, {
    options: { view: CONVERSATION_VIEW_OPTIONS, status: STATUS_OPTIONS, assigned: assignedOptions },
  });
  const { view } = filters;
  const statusOptions = CONVERSATION_VIEW_STATUSES[view];
  const status = (statusOptions.find((o) => o.value === filters.status) ?? statusOptions[0]).value;
  const closedRange = toDateRange(filters.from, filters.to);

  const { data, isLoading } = useConversations({
    page,
    limit: CHAT_PAGE_SIZE,
    status,
    assigned: filters.assigned || undefined,
    search: search || undefined,
    ...(view === "history" && closedRangeParams(closedRange)),
  });
  const result = data?.data;

  const filterItems: FilterGroupItem[] = [
    {
      id: "status",
      label: "Status",
      control: (
        <SingleSelect
          options={statusOptions}
          value={status}
          onChange={(v) => setFilters({ status: v === statusOptions[0].value ? "" : (v as ConversationStatusFilter) })}
          aria-label="Filter by status"
        />
      ),
    },
    {
      id: "assigned",
      label: "Assigned to",
      control: (
        <SingleSelect
          options={assignedOptions}
          value={filters.assigned}
          onChange={(v) => setFilters({ assigned: v })}
          placeholder="Anyone"
          aria-label="Filter by assignee"
        />
      ),
    },
  ];
  if (view === "history") {
    filterItems.push({
      id: "closed",
      label: "Closed date",
      control: (
        <DateRangePicker
          value={closedRange}
          onChange={({ from = "", to = "" }) => setFilters({ from, to })}
          placeholder="Closed any time"
          allowClear
          align="start"
        />
      ),
    });
  }
  // The date range is one filter, and the Inbox/History tab isn't one.
  const activeCount = [status !== statusOptions[0].value, filters.assigned, view === "history" && closedRange.from].filter(Boolean).length;

  return (
    <Card className={cn("flex min-h-0 flex-col overflow-hidden", className)}>
      <div className="space-y-2 border-b border-border p-3">
        <SegmentedControl
          options={CONVERSATION_VIEW_OPTIONS}
          value={view}
          onChange={(next) => setFilters({ view: next, status: "", from: "", to: "" })}
          ariaLabel="Chats to show"
          fullWidth
        />
        <div className="flex items-center gap-2">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg/40" />
            <Input
              placeholder="Search chats…"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="pl-9"
              aria-label="Search by name, email or message"
            />
          </div>
          <FilterGroup
            collapsed
            filters={filterItems}
            activeCount={activeCount}
            onClear={() => setFilters({ status: "", assigned: "", from: "", to: "" })}
          />
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {isLoading ? (
          <ListSkeleton rows={6} />
        ) : !result?.items.length ? (
          <EmptyState
            icon={MessagesSquare}
            title={search || activeCount ? "No matching conversations" : EMPTY_TEXT[view].title}
            description={EMPTY_TEXT[view].description}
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
