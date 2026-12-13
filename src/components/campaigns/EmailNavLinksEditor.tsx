import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { DESIGN_LIMITS } from "@/config/emailBuilder";
import type { NavLink } from "@/types/campaign";

interface EmailNavLinksEditorProps {
  links: NavLink[];
  onChange: (links: NavLink[]) => void;
}

/** Text links for a header menu or footer: a label and where it goes. */
export function EmailNavLinksEditor({ links, onChange }: EmailNavLinksEditorProps) {
  const update = (i: number, patch: Partial<NavLink>) => onChange(links.map((l, j) => (j === i ? { ...l, ...patch } : l)));

  return (
    <div className="space-y-2">
      {links.map((link, i) => (
        <div key={i} className="space-y-1.5 rounded-lg border border-border p-2">
          <div className="flex items-center gap-1.5">
            <Input size="sm" placeholder="Label" value={link.label} onChange={(e) => update(i, { label: e.target.value })} className="flex-1" />
            <Button type="button" variant="ghost" size="icon" className="h-7 w-7" aria-label="Remove link" onClick={() => onChange(links.filter((_, j) => j !== i))}>
              <X className="h-3.5 w-3.5" />
            </Button>
          </div>
          <Input size="sm" placeholder="/shop or https://…" value={link.url} onChange={(e) => update(i, { url: e.target.value })} />
        </div>
      ))}
      {links.length < DESIGN_LIMITS.maxNavLinks ? (
        <Button type="button" variant="secondary" size="sm" onClick={() => onChange([...links, { label: "", url: "" }])}>
          <Plus className="h-3.5 w-3.5" />
          Add link
        </Button>
      ) : null}
    </div>
  );
}
