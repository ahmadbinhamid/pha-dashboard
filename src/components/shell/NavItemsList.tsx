import { usePathname } from "@/hooks";
import { NavGroup } from "@/components/shell/NavGroup";
import { NAV_LAYOUT, isNavItemActive, visibleNavItems, type NavEntry } from "@/config/nav";
import { useMyAccess } from "@/hooks/useMyAccess";
import { NavItemLink } from "@/components/shell/NavItemLink";
import { useChatUnreadCount } from "@/hooks/useChat";

export function NavItemsList({
  collapsed = false,
  onItemClick,
}: {
  collapsed?: boolean;
  onItemClick?: () => void;
}) {
  const pathname = usePathname();
  const { can } = useMyAccess();
  const visible = new Map(visibleNavItems(can).map((item) => [item.href, item]));
  const badges: Record<string, number> = { "/messages": useChatUnreadCount() };
  const linkFor = (href: string) => {
    const item = visible.get(href);
    return item ? (
      <NavItemLink
        key={href}
        item={item}
        active={isNavItemActive(item, pathname)}
        collapsed={collapsed}
        onItemClick={onItemClick}
        badge={badges[href]}
      />
    ) : null;
  };

  // Icon-only rail: groups can't expand there, so list their links flat.
  if (collapsed) {
    const hrefs = NAV_LAYOUT.flatMap((e) =>
      e.kind === "item" ? [e.href] : e.kind === "group" ? e.children.flatMap((c) => (c.kind === "item" ? [c.href] : [])) : [],
    );
    return <ul className="space-y-0.5">{hrefs.map(linkFor)}</ul>;
  }

  return <ul className="space-y-0.5">{NAV_LAYOUT.map((entry, i) => renderEntry(entry, i))}</ul>;

  function renderEntry(entry: NavEntry, index: number) {
    if (entry.kind === "item") return linkFor(entry.href);
    if (entry.kind === "divider") return <li key={`divider-${index}`} role="separator" className="mx-2.5 my-3 border-t border-border" />;

    const items = entry.children.filter((c) => c.kind === "item" && visible.has(c.href));
    // Hidden entirely when the user can open none of its pages.
    if (!items.length) return null;
    const active = items.some((c) => c.kind === "item" && isNavItemActive(visible.get(c.href)!, pathname));
    return (
      <NavGroup key={entry.label} label={entry.label} icon={entry.icon} active={active}>
        {entry.children.map((child) =>
          child.kind === "heading" ? (
            <li key={child.label} className="px-2.5 pt-2 pb-0.5 text-2xs font-medium text-fg/45">
              {child.label}
            </li>
          ) : (
            linkFor(child.href)
          ),
        )}
      </NavGroup>
    );
  }
}
