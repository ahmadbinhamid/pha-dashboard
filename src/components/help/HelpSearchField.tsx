import { Search } from "lucide-react";
import { Input } from "@/components/ui/Input";

interface HelpSearchFieldProps {
  value: string;
  onChange: (value: string) => void;
}

/** Search box for Help Centre articles. */
export function HelpSearchField({ value, onChange }: HelpSearchFieldProps) {
  return (
    <div className="relative w-full">
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg/40" />
      <Input
        type="search"
        size="lg"
        placeholder="Search help articles, e.g. “push to eBay” or “send invoice”"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label="Search help articles"
        className="pl-9"
      />
    </div>
  );
}
