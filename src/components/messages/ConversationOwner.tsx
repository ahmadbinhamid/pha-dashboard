import { useState } from "react";
import { UserRoundPlus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { AssignChatModal } from "@/components/messages/AssignChatModal";
import { PERMISSIONS } from "@/config/permissions";
import { useAuth, useToast } from "@/context";
import { useChatAssignees, useUpdateConversation } from "@/hooks/useChat";
import { useMyAccess } from "@/hooks/useMyAccess";
import { personName } from "@/lib/chat/conversation";
import type { ConversationSummary, ConversationUpdate } from "@/types/chat";

interface ConversationOwnerProps {
  conversation: ConversationSummary;
  // Called when handing the chat on ends this person's access to it.
  onLostAccess: () => void;
}

/** Who has the chat: reassign it, or take it when that's all you may do. */
export function ConversationOwner({ conversation, onLostAccess }: ConversationOwnerProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const { can } = useMyAccess();
  const assignees = useChatAssignees();
  const update = useUpdateConversation(conversation._id);
  const [assigning, setAssigning] = useState(false);

  const owner = conversation.assigned_to;
  const ownerName = owner ? personName(owner) : "Unassigned";
  const canAssign = can(PERMISSIONS.messages.assign);
  const canTake = can(PERMISSIONS.messages.reply) && owner?._id !== user?._id;

  const assign = (payload: ConversationUpdate) =>
    update.mutate(payload, {
      onSuccess: (res) => {
        const next = res.data.conversation.assigned_to;
        setAssigning(false);
        toast({ title: next ? `Assigned to ${personName(next)}` : "Chat unassigned", tone: "success" });
        if (next && next._id !== user?._id && !can(PERMISSIONS.messages.viewAll)) onLostAccess();
      },
    });

  if (!canAssign) {
    return (
      <div className="flex min-w-0 items-center gap-2">
        <span className="truncate text-xs text-fg/55">{ownerName}</span>
        {canTake && user && (
          <Button variant="secondary" size="sm" disabled={update.isPending} onClick={() => assign({ assigned_to: user._id })}>
            Assign to me
          </Button>
        )}
      </div>
    );
  }

  return (
    <>
      <Button
        variant="secondary"
        size="sm"
        className="max-w-44 min-w-0"
        onClick={() => setAssigning(true)}
        aria-label={`Assigned to: ${ownerName}. Change`}
      >
        <UserRoundPlus className="h-4 w-4 shrink-0 text-fg/55" />
        <span className="truncate">{ownerName}</span>
      </Button>
      <AssignChatModal
        open={assigning}
        onOpenChange={setAssigning}
        assignees={assignees}
        currentId={owner?._id ?? null}
        saving={update.isPending}
        onAssign={assign}
      />
    </>
  );
}
