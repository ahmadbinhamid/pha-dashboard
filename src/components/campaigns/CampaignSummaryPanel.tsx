import type { ReactNode } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/Card";
import { CampaignChecklist } from "@/components/campaigns/CampaignChecklist";
import { CampaignInboxPreview } from "@/components/campaigns/CampaignInboxPreview";
import type { CampaignChecklistItem } from "@/types/campaign";

interface CampaignSummaryPanelProps {
  subject: string;
  preheader: string;
  checklist: CampaignChecklistItem[];
  // The send card once saved; before that, a note on what comes next.
  children?: ReactNode;
}

/** Sticky right column of the editor: inbox preview and what's left to do. */
export function CampaignSummaryPanel({ subject, preheader, checklist, children }: CampaignSummaryPanelProps) {
  const doneCount = checklist.filter((i) => i.done).length;
  const remaining = checklist.length - doneCount;

  return (
    <div className="space-y-4 lg:sticky lg:top-below-header lg:self-start">
      {children}
      <Card>
        <CardHeader
          title="Before you send"
          description={remaining ? `${doneCount} of ${checklist.length} done` : "Everything's filled in"}
        />
        <CardContent className="space-y-4">
          <CampaignChecklist items={checklist} />
          <div className="space-y-2 border-t border-border pt-4">
            <p className="text-xs font-medium text-fg/60">In the inbox</p>
            <CampaignInboxPreview subject={subject} preheader={preheader} />
          </div>
          {children ? null : (
            <p className="border-t border-border pt-4 text-xs text-fg/60">
              Once it's created you can send yourself a test, then send it now or schedule it.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
