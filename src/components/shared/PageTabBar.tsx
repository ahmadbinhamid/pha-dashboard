import type { ReactNode } from "react";
import { cn } from "@/utils/cn";

export type PageTabStatus = "ok" | "warn" | "muted";

export interface PageTabItem<T extends string> {
  id: T;
  label: string;
  icon?: (props: { className?: string }) => ReactNode;
  // Small count after the label, e.g. how many records the tab holds.
  count?: number;
  // Dot after the label: on / needs attention / off.
  status?: PageTabStatus;
  // Spoken and hovered meaning of the count or dot.
  hint?: string;
}

interface PageTabBarProps<T extends string> {
  tabs: readonly PageTabItem<T>[];
  activeId: T;
  onSelect: (id: T) => void;
  ariaLabel: string;
}

const STATUS_DOT: Record<PageTabStatus, string> = {
  ok: "bg-ok",
  warn: "bg-warn",
  muted: "bg-fg/25",
};

// relative: anchors the sr-only hints so they can't widen the page.
/** Underlined top-level tabs; scrolls sideways instead of wrapping. */
export function PageTabBar<T extends string>({ tabs, activeId, onSelect, ariaLabel }: PageTabBarProps<T>) {
  return (
    <div role="tablist" aria-label={ariaLabel} className="no-scrollbar relative -mb-px flex items-center gap-5 overflow-x-auto">
      {tabs.map((tab) => {
        const active = tab.id === activeId;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={active}
            title={tab.hint}
            onClick={() => onSelect(tab.id)}
            className={cn(
              "flex shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 pb-3 text-xs font-semibold transition-colors",
              "outline-none! focus-visible:text-fg",
              active ? "border-primary text-primary" : "border-transparent text-fg/55 hover:text-fg",
            )}
          >
            {tab.icon?.({ className: "h-3.5 w-3.5" })}
            {tab.label}
            {tab.count !== undefined ? (
              <span className={cn("rounded-full px-1.5 py-px text-2xs tabular-nums", active ? "bg-primary/10" : "bg-bg-2")}>
                {tab.count}
              </span>
            ) : null}
            {tab.status ? <span aria-hidden="true" className={cn("h-1.5 w-1.5 rounded-full", STATUS_DOT[tab.status])} /> : null}
            {tab.hint ? <span className="sr-only">({tab.hint})</span> : null}
          </button>
        );
      })}
    </div>
  );
}
