import { createContext, useContext, type ReactNode } from "react";
import { createPortal } from "react-dom";

// The sticky page header's action slot; null where actions shouldn't show.
const PageHeaderActionsContext = createContext<HTMLElement | null>(null);

export const PageHeaderActionsProvider = PageHeaderActionsContext.Provider;

/** Renders a form's Save/Discard into the page's sticky header. */
export function PageHeaderActions({ children }: { children: ReactNode }) {
  const target = useContext(PageHeaderActionsContext);
  if (!target) return null;
  return createPortal(children, target);
}

/** Mutes header actions from a hidden but still-mounted tab panel. */
export function PageHeaderActionsScope({ active, children }: { active: boolean; children: ReactNode }) {
  const target = useContext(PageHeaderActionsContext);
  return <PageHeaderActionsProvider value={active ? target : null}>{children}</PageHeaderActionsProvider>;
}
