import Link from "@/components/ui/Link";
import { erpNavIconClass, erpNavRowClass } from "@/config/navStyles";
import { cn } from "@/utils/cn";
import type { NavItem } from "@/config/nav";

interface NavItemLinkProps {
  item: NavItem;
  active: boolean;
  collapsed: boolean;
  onItemClick?: () => void;
  // Unread count; a dot in the icon-only rail, a pill otherwise.
  badge?: number;
}

export function NavItemLink({ item, active, collapsed, onItemClick, badge = 0 }: NavItemLinkProps) {
  const label = badge > 99 ? "99+" : String(badge);
  return (
    <li>
      <Link
        href={item.href}
        title={item.label}
        onClick={onItemClick}
        aria-label={badge ? `${item.label}, ${label} unread` : undefined}
        className={erpNavRowClass(active, collapsed)}
      >
        <span className={cn(erpNavIconClass(active), "relative")} aria-hidden="true">
          {item.icon({ className: "h-3.75 w-3.75" })}
          {collapsed && badge > 0 ? <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-accent" /> : null}
        </span>
        {!collapsed ? <span className="min-w-0 flex-1 truncate pr-1">{item.label}</span> : null}
        {!collapsed && badge > 0 ? (
          <span className="ml-auto flex h-4 min-w-4 shrink-0 items-center justify-center rounded-full bg-accent px-1 text-3xs font-semibold leading-none text-accent-fg">
            {label}
          </span>
        ) : null}
      </Link>
    </li>
  );
}
