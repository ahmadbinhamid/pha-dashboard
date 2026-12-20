import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Settings2 } from "lucide-react";
import { StickyHeaderPage } from "@/components/layouts/StickyHeaderPage";
import { Button } from "@/components/ui/Button";
import { Can } from "@/components/auth/Can";
import { ChatSettingsModal } from "@/components/messages/ChatSettingsModal";
import { ConversationList } from "@/components/messages/ConversationList";
import { ConversationThread } from "@/components/messages/ConversationThread";
import { PERMISSIONS } from "@/config/permissions";
import { cn } from "@/utils/cn";

const THREAD_PARAM = "c";

export default function MessagesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedId = searchParams.get(THREAD_PARAM);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const select = (id: string | null) =>
    setSearchParams(
      (prev) => {
        const params = new URLSearchParams(prev);
        if (id) params.set(THREAD_PARAM, id);
        else params.delete(THREAD_PARAM);
        return params;
      },
      { replace: true },
    );

  return (
    <StickyHeaderPage
      title="Messages"
      description="Live chats from your website. Reply here and the shopper sees it straight away."
      actions={
        <Can permission={PERMISSIONS.messages.manage}>
          <Button variant="secondary" onClick={() => setSettingsOpen(true)}>
            <Settings2 className="h-4 w-4" />
            Chat settings
          </Button>
        </Can>
      }
    >
      {/* One pane at a time below lg, so a thread gets the full width. */}
      <div className="grid h-[calc(100dvh-var(--page-header-height,0px)-8rem)] min-h-96 gap-4 lg:grid-cols-[22rem_minmax(0,1fr)]">
        <ConversationList
          selectedId={selectedId}
          onSelect={select}
          className={cn(selectedId && "max-lg:hidden")}
        />
        <ConversationThread
          conversationId={selectedId}
          onBack={() => select(null)}
          onOpenChat={select}
          className={cn(!selectedId && "max-lg:hidden")}
        />
      </div>
      <ChatSettingsModal open={settingsOpen} onOpenChange={setSettingsOpen} />
    </StickyHeaderPage>
  );
}
