import { useOrgSettings } from "@/context/orgSettings";
import { fillMergeTags } from "@/lib/campaigns/campaignForm";

interface CampaignInboxPreviewProps {
  subject: string;
  preheader: string;
}

/** How the email shows in an inbox list, with merge tags filled in. */
export function CampaignInboxPreview({ subject, preheader }: CampaignInboxPreviewProps) {
  const storeName = useOrgSettings().settings.storeName || "Your store";
  const filledSubject = fillMergeTags(subject.trim());
  const filledPreheader = fillMergeTags(preheader.trim());

  return (
    <div className="flex gap-3 rounded-xl border border-border bg-bg px-3 py-3">
      <span
        aria-hidden="true"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-semibold text-accent-fg"
      >
        {storeName.charAt(0).toUpperCase()}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2">
          <span className="truncate text-compact font-semibold text-fg">{storeName}</span>
          <span className="shrink-0 text-2xs text-fg/45">Now</span>
        </div>
        <p className={filledSubject ? "truncate text-compact text-fg" : "truncate text-compact text-fg/35 italic"}>
          {filledSubject || "Your subject line"}
        </p>
        <p className="truncate text-xs text-fg/50">{filledPreheader || "Preview text shows here"}</p>
      </div>
    </div>
  );
}
