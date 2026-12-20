import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { Modal, ModalContent, ModalDescription, ModalFooter, ModalHeader, ModalTitle } from "@/components/ui/Modal";
import { SingleSelect } from "@/components/ui/SingleSelect";
import { Textarea } from "@/components/ui/Textarea";
import { CHAT_MESSAGE_MAX } from "@/config/chat";
import type { ChatAssignee, ConversationUpdate } from "@/types/chat";

interface AssignChatModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  assignees: ChatAssignee[];
  currentId: string | null;
  saving: boolean;
  onAssign: (payload: ConversationUpdate) => void;
}

const UNASSIGNED = "";

/** Hands a chat to a teammate, with an optional note only staff can read. */
export function AssignChatModal({ open, onOpenChange, assignees, currentId, saving, onAssign }: AssignChatModalProps) {
  const [assigneeId, setAssigneeId] = useState(UNASSIGNED);
  const [note, setNote] = useState("");

  useEffect(() => {
    if (!open) return;
    setAssigneeId(currentId ?? UNASSIGNED);
    setNote("");
  }, [open, currentId]);

  const options = [
    { value: UNASSIGNED, label: "Unassigned" },
    ...assignees.map((a) => ({ value: a._id, label: a.name })),
  ];
  const text = assigneeId ? note.trim() : "";
  const changed = assigneeId !== (currentId ?? UNASSIGNED) || Boolean(text);

  return (
    <Modal open={open} onOpenChange={onOpenChange}>
      <ModalContent className="max-w-md">
        <ModalHeader>
          <ModalTitle>Assign chat</ModalTitle>
          <ModalDescription>They get an alert straight away.</ModalDescription>
        </ModalHeader>
        <div className="space-y-4">
          <FormField label="Assign to" htmlFor="chat-assignee">
            <SingleSelect id="chat-assignee" options={options} value={assigneeId} onChange={setAssigneeId} />
          </FormField>
          {assigneeId && (
            <FormField label="Note for them" htmlFor="chat-note" hint="Optional. Only your team sees this, never the customer.">
              <Textarea
                id="chat-note"
                size="sm"
                rows={3}
                maxLength={CHAT_MESSAGE_MAX}
                placeholder="What do they need to know?"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </FormField>
          )}
        </div>
        <ModalFooter>
          <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            type="button"
            disabled={!changed || saving}
            onClick={() => onAssign({ assigned_to: assigneeId || null, ...(text && { note: text }) })}
          >
            {saving ? "Saving…" : "Assign"}
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
