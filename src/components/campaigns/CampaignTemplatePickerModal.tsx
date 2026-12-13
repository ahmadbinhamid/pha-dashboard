import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { FilePlus2, LayoutTemplate } from "lucide-react";
import { CampaignTemplateTile } from "@/components/campaigns/CampaignTemplateTile";
import { EmailDesignThumbnail } from "@/components/campaigns/EmailDesignThumbnail";
import { SaveTemplateModal } from "@/components/campaigns/SaveTemplateModal";
import { TemplateActionsMenu } from "@/components/campaigns/TemplateActionsMenu";
import { Modal, ModalContent, ModalDescription, ModalHeader, ModalTitle } from "@/components/ui/Modal";
import { STARTER_TEMPLATES } from "@/config/campaignTemplates";
import { useToast } from "@/context";
import { TEMPLATES_QUERY_KEY, deleteTemplate, duplicateTemplate, getTemplates } from "@/lib/api/campaigns";
import { cloneDesign, emptyDesign, normalizeDesign } from "@/lib/campaigns/emailDesign";
import { pluralize } from "@/utils/format";
import type { CampaignTemplate, EmailDesign } from "@/types/campaign";

interface CampaignTemplatePickerModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPick: (design: EmailDesign) => void;
}

export function CampaignTemplatePickerModal({ open, onOpenChange, onPick }: CampaignTemplatePickerModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [renaming, setRenaming] = useState<CampaignTemplate | null>(null);
  const { data } = useQuery({ queryKey: TEMPLATES_QUERY_KEY, queryFn: getTemplates, enabled: open });
  const saved = data?.data ?? [];

  const deleteMutation = useMutation({
    mutationFn: deleteTemplate,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: TEMPLATES_QUERY_KEY });
      toast({ title: "Template deleted", tone: "success" });
    },
    onError: (err: Error) => toast({ title: "Couldn't delete the template", description: err.message, tone: "danger" }),
  });

  const duplicateMutation = useMutation({
    mutationFn: duplicateTemplate,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: TEMPLATES_QUERY_KEY });
      toast({ title: "Template copied", tone: "success" });
    },
    onError: (err: Error) => toast({ title: "Couldn't copy the template", description: err.message, tone: "danger" }),
  });

  const pick = (design: EmailDesign) => {
    onPick(cloneDesign(design));
    onOpenChange(false);
  };

  return (
    <Modal open={open} onOpenChange={onOpenChange}>
      <ModalContent className="max-w-4xl">
        <ModalHeader>
          <ModalTitle>Choose a template</ModalTitle>
          <ModalDescription>Replaces the current design. You can change every block afterwards.</ModalDescription>
        </ModalHeader>
        <div className="max-h-[65vh] space-y-5 overflow-y-auto">
          <section className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-fg/50">Starters</h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
              <CampaignTemplateTile
                icon={FilePlus2}
                title="Blank"
                description="Start from an empty email"
                onClick={() => pick(emptyDesign())}
                subtle
              />
              {STARTER_TEMPLATES.map((t) => (
                <CampaignTemplateTile
                  key={t.key}
                  icon={LayoutTemplate}
                  title={t.name}
                  description={t.description}
                  preview={<EmailDesignThumbnail design={t.design} />}
                  onClick={() => pick(t.design)}
                />
              ))}
            </div>
          </section>
          <section className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-fg/50">Your templates</h3>
            {saved.length ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
                {saved.map((t) => (
                  <div key={t._id} className="relative">
                    <CampaignTemplateTile
                      icon={LayoutTemplate}
                      title={t.name}
                      description={`${pluralize(t.design.blocks.length, "block")} · saved ${new Date(t.updated_at).toLocaleDateString()}`}
                      preview={<EmailDesignThumbnail design={normalizeDesign(t.design)} />}
                      onClick={() => pick(t.design)}
                    />
                    <TemplateActionsMenu
                      name={t.name}
                      onRename={() => setRenaming(t)}
                      onDuplicate={() => duplicateMutation.mutate(t._id)}
                      onDelete={() => deleteMutation.mutate(t._id)}
                    />
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-fg/55">None yet. Use "Save as template" in the designer to reuse a layout.</p>
            )}
          </section>
        </div>
      </ModalContent>
      {renaming ? (
        <SaveTemplateModal open onOpenChange={(o) => !o && setRenaming(null)} template={renaming} />
      ) : null}
    </Modal>
  );
}
