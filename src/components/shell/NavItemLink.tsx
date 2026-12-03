import Link from "@/components/ui/Link";
import { erpNavIconClass, erpNavRowClass } from "@/config/navStyles";
import type { NavItem } from "@/config/nav";

interface NavItemLinkProps {
  item: NavItem;
  active: boolean;
  collapsed: boolean;
  onItemClick?: () => void;
}

export function NavItemLink({ item, active, collapsed, onItemClick }: NavItemLinkProps) {
  return (
    <li>
      <Link href={item.href} title={item.label} onClick={onItemClick} className={erpNavRowClass(active, collapsed)}>
        <span className={erpNavIconClass(active)} aria-hidden="true">
          {item.icon({ className: "h-3.75 w-3.75" })}
        </span>
        {!collapsed ? <span className="min-w-0 truncate pr-1">{item.label}</span> : null}
      </Link>
    </li>
  );
}
