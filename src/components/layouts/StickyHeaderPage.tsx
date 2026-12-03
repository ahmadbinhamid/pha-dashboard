import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import { BreadcrumbNav, type BreadcrumbItem } from "@/components/ui/BreadcrumbNav";
import { PageHeader } from "@/components/shared/PageHeader";
import { StickyPageHeader } from "@/components/shared/StickyPageHeader";
import { PageHeaderActionsProvider } from "@/context/pageHeaderActions";
import { useElementHeight } from "@/hooks/useElementHeight";
import { cn } from "@/utils/cn";

interface StickyHeaderPageProps {
  title: ReactNode;
  description?: ReactNode;
  breadcrumb?: BreadcrumbItem[];
  // Status badge shown beside the title.
  badge?: ReactNode;
  // Page-level buttons, placed before any form's Save/Discard.
  actions?: ReactNode;
  // Kept pinned under the title, e.g. a tab bar.
  below?: ReactNode;
  children: ReactNode;
}

/** Page whose header (and any form's Save/Discard) stays pinned on scroll. */
export function StickyHeaderPage({ title, description, breadcrumb, badge, actions, below, children }: StickyHeaderPageProps) {
  const headerRef = useRef<HTMLDivElement>(null);
  const headerHeight = useElementHeight(headerRef);
  const [actionsEl, setActionsEl] = useState<HTMLDivElement | null>(null);
  // Sticky side panels read this via the top-below-header utility.
  const style = { "--page-header-height": `${headerHeight}px` } as CSSProperties;

  return (
    <div className="space-y-6" style={style}>
      <StickyPageHeader ref={headerRef} className={cn("space-y-3 border-b border-border", !below && "pb-3")}>
        {breadcrumb ? <BreadcrumbNav items={breadcrumb} /> : null}
        <PageHeader
          title={
            <span className="flex min-w-0 items-center gap-2">
              <span className="truncate">{title}</span>
              {badge}
            </span>
          }
          // Hidden on phones, where a pinned description would eat the screen.
          description={description ? <span className="hidden sm:inline">{description}</span> : undefined}
        >
          {actions}
          <div ref={setActionsEl} className="flex items-center gap-2 empty:hidden" />
        </PageHeader>
        {below}
      </StickyPageHeader>
      <PageHeaderActionsProvider value={actionsEl}>{children}</PageHeaderActionsProvider>
    </div>
  );
}
