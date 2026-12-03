import { useEffect, useId, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import type { NavItem } from "@/config/nav";
import { erpNavIconClass, erpNavRowClass } from "@/config/navStyles";
import { cn } from "@/utils/cn";

interface NavGroupProps {
  label: string;
  icon: NavItem["icon"];
  // Opens the group when one of its pages is the current page.
  active: boolean;
  children: ReactNode;
}

/** Collapsible sidebar section with an indented, rule-lined list of links. */
export function NavGroup({ label, icon, active, children }: NavGroupProps) {
  const [open, setOpen] = useState(active);
  const contentId = useId();

  // Navigating into the group (e.g. from search) expands it.
  useEffect(() => {
    if (active) setOpen(true);
  }, [active]);

  return (
    <li>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={contentId}
        onClick={() => setOpen((o) => !o)}
        className={cn(erpNavRowClass(false, false), "w-full", active && "text-fg")}
      >
        <span className={erpNavIconClass(active)} aria-hidden="true">
          {icon({ className: "h-[15px] w-[15px]" })}
        </span>
        <span className={cn("min-w-0 flex-1 truncate text-left", active && "font-semibold")}>{label}</span>
        <ChevronDown className={cn("h-3.5 w-3.5 shrink-0 text-fg/40 transition-transform", !open && "-rotate-90")} />
      </button>
      {open ? (
        <ul id={contentId} className="mt-0.5 ml-[18px] space-y-0.5 border-l border-border pl-2">
          {children}
        </ul>
      ) : null}
    </li>
  );
}
