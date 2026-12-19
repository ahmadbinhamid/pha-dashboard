
import { startTransition, useEffect, useMemo, useState } from "react";
import { cn } from "@/utils/cn";
import { Sidebar } from "@/components/shell/Sidebar";
import { Topbar } from "@/components/shell/Topbar";
import { MobileSidebar } from "@/components/shell/MobileSidebar";
import { ChatRealtimeSync } from "@/components/messages/ChatRealtimeSync";
import { OrderRealtimeSync } from "@/components/orders/OrderRealtimeSync";
import { PushSync } from "@/components/notifications/PushSync";
import { ImpersonationBanner } from "@/components/shell/ImpersonationBanner";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { isSidebarAutoCollapsed } from "@/config/nav";
import { usePathname } from "@/hooks/usePathname";

const SIDEBAR_COLLAPSED_KEY = "pha-erp-sidebar-collapsed";

export function AppShell({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const autoCollapse = isSidebarAutoCollapsed(usePathname());
  // Expanded by hand on an auto-collapse page; not saved as the preference.
  const [peek, setPeek] = useState(false);
  const [prevAutoCollapse, setPrevAutoCollapse] = useState(autoCollapse);
  if (prevAutoCollapse !== autoCollapse) {
    setPrevAutoCollapse(autoCollapse);
    setPeek(false);
  }
  const collapsed = autoCollapse ? !peek : sidebarCollapsed;

  useEffect(() => {
    try {
      const v = localStorage.getItem(SIDEBAR_COLLAPSED_KEY);
      if (v === "1") startTransition(() => setSidebarCollapsed(true));
    } catch { /* ignore */ }
  }, []);

  const togglePreference = useMemo(
    () => () => {
      setSidebarCollapsed((prev) => {
        const next = !prev;
        try { localStorage.setItem(SIDEBAR_COLLAPSED_KEY, next ? "1" : "0"); } catch { /* ignore */ }
        return next;
      });
    },
    [],
  );

  const toggleSidebar = autoCollapse ? () => setPeek((p) => !p) : togglePreference;

  const close = useMemo(() => () => setMobileOpen(false), []);

  return (
    // Block layout for print: flex never splits across pages, cutting invoices.
    <div className="flex h-dvh w-full overflow-hidden bg-bg print:block print:h-auto print:overflow-visible">
      <div className="pointer-events-none absolute inset-0 noise" aria-hidden="true" />

      <aside
        className={cn(
          "hidden h-dvh shrink-0 transition-[width] duration-200 ease-out lg:block print:hidden",
          collapsed ? "w-18" : "w-65",
        )}
      >
        <Sidebar collapsed={collapsed} />
      </aside>
      <ChatRealtimeSync />
      <OrderRealtimeSync />
      <PushSync />

      <div className="print:hidden">
        <MobileSidebar open={mobileOpen} onClose={close} />
      </div>

      {/* Not a scroller, so the toggle overhanging the sidebar isn't clipped. */}
      <div className="relative flex h-dvh min-w-0 flex-1 flex-col print:block print:h-auto">
        <button
          type="button"
          onClick={toggleSidebar}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className={cn(
            "absolute left-0 top-5 z-30 hidden -translate-x-1/2 lg:flex print:hidden",
            "h-6 w-6 items-center justify-center",
            "rounded-xs border border-border bg-bg shadow-sm",
            "text-fg/40 transition hover:bg-bg-2 hover:text-fg",
          )}
        >
          {collapsed
            ? <PanelLeftOpen className="h-3.5 w-3.5" />
            : <PanelLeftClose className="h-3.5 w-3.5" />
          }
        </button>

        <ImpersonationBanner />
        <div className="print:hidden">
          <Topbar onOpenMobile={() => setMobileOpen(true)} />
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto print:h-auto print:overflow-visible">
          <main
            className={cn(
              "w-full min-w-0 px-4 py-section sm:px-6 lg:px-10",
              "pb-[max(1.5rem,env(safe-area-inset-bottom))]",
              "print:px-0 print:py-0",
            )}
          >
            {/* Capped so grids and charts don't sprawl on ultra-wide screens. */}
            <div className="mx-auto w-full min-w-0 max-w-[1600px]">{children}</div>
          </main>
        </div>
      </div>
    </div>
  );
}
