import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { Modal, ModalContent, ModalDescription, ModalFooter, ModalHeader, ModalTitle } from "@/components/ui/Modal";
import { useToast } from "@/context";
import { TEMPLATES_QUERY_KEY, createTemplate, renameTemplate } from "@/lib/api/campaigns";
import type { CampaignTemplate, EmailDesign } from "@/types/campaign";

// Save a new template from a design, or rename an existing one.
type SaveTemplateModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
} & ({ design: EmailDesign; defaultName: string; template?: never } | { template: CampaignTemplate; design?: never; defaultName?: never });

const TEMPLATE_NAME_MAX = 80;

export function SaveTemplateModal({ open, onOpenChange, design, defaultName, template }: SaveTemplateModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [name, setName] = useState("");

  const initialName = template?.name ?? defaultName ?? "";

  useEffect(() => {
    if (open) setName(initialName);
  }, [open, initialName]);

  const mutation = useMutation({
    mutationFn: () => (template ? renameTemplate(template._id, name.trim()) : createTemplate({ name: name.trim(), design: design! })),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: TEMPLATES_QUERY_KEY });
      toast(
        template
          ? { title: "Template renamed", tone: "success" }
          : { title: "Template saved", description: "Pick it from Templates on any campaign.", tone: "success" },
      );
      onOpenChange(false);
    },
    onError: (err: Error) => toast({ title: "Couldn't save the template", description: err.message, tone: "danger" }),
  });

  return (
    <Modal open={open} onOpenChange={onOpenChange}>
      <ModalContent>
        <ModalHeader>
          <ModalTitle>{template ? "Rename template" : "Save as template"}</ModalTitle>
          <ModalDescription>
            {template ? "The design stays the same." : "Keeps this layout so your team can start new campaigns from it."}
          </ModalDescription>
        </ModalHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            mutation.mutate();
          }}
        >
          <FormField label="Template name" required>
            <Input value={name} onChange={(e) => setName(e.target.value)} autoFocus maxLength={TEMPLATE_NAME_MAX} />
          </FormField>
          <ModalFooter>
            <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={!name.trim() || mutation.isPending}>
              {template ? "Rename" : "Save template"}
            </Button>
          </ModalFooter>
        </form>
      </ModalContent>
    </Modal>
  );
}
