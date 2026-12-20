import {
  House,
  Package,
  RefreshCw,
  Layers,
  Users,
  Building2,
  ShoppingCart,
  CreditCard,
  Boxes,
  History,
  Settings,
  BarChart2,
  Tags,
  Store,
  Megaphone,
  SearchCheck,
  LifeBuoy,
  MessagesSquare,
} from "lucide-react";
import { CAMPAIGNS_PAGE_PERMISSIONS } from "@/config/campaigns";
import { PERMISSIONS, type PermissionCheck } from "@/config/permissions";

export type NavItem = {
  label: string;
  href: string;
  icon: (props: React.SVGProps<SVGSVGElement>) => React.ReactNode;
  // Extra active-path prefixes for create/edit routes outside the page's href.
  activeMatch?: string[];
  // Omitted when the page gates its own contents (Settings tabs).
  permission?: PermissionCheck;
};

export const NAV_ITEMS: NavItem[] = [
  { label: "Home", href: "/", icon: (p) => <House {...p} />, permission: PERMISSIONS.dashboard.view },
  { label: "Products", href: "/products", icon: (p) => <Package {...p} />, permission: PERMISSIONS.products.view },
  { label: "Categories", href: "/categories", icon: (p) => <Layers {...p} />, permission: PERMISSIONS.categories.view },
  { label: "Inventory", href: "/inventory", icon: (p) => <Boxes {...p} />, permission: PERMISSIONS.inventory.view },
  { label: "Tag manager", href: "/tags", icon: (p) => <Tags {...p} />, permission: PERMISSIONS.tags.view },
  { label: "Customers", href: "/customers", icon: (p) => <Users {...p} />, permission: PERMISSIONS.customers.view },
  { label: "Businesses", href: "/businesses", icon: (p) => <Building2 {...p} />, permission: PERMISSIONS.businesses.view },
  { label: "Messages", href: "/messages", icon: (p) => <MessagesSquare {...p} />, permission: PERMISSIONS.messages.view },
  { label: "Orders", href: "/orders", icon: (p) => <ShoppingCart {...p} />, permission: PERMISSIONS.orders.view },
  { label: "Payments", href: "/payments", icon: (p) => <CreditCard {...p} />, permission: PERMISSIONS.payments.view },
  { label: "Storefront", href: "/storefront", icon: (p) => <Store {...p} />, permission: PERMISSIONS.storefront.view },
  { label: "SEO & Content", href: "/seo", icon: (p) => <SearchCheck {...p} />, permission: PERMISSIONS.seo.view },
  { label: "Campaigns", href: "/campaigns", icon: (p) => <Megaphone {...p} />, permission: CAMPAIGNS_PAGE_PERMISSIONS },
  { label: "Reports", href: "/reports", icon: (p) => <BarChart2 {...p} />, permission: PERMISSIONS.reports.view },
  { label: "Channel sync", href: "/channel-sync", icon: (p) => <RefreshCw {...p} />, permission: PERMISSIONS.listings.view },
  { label: "Activity Log", href: "/activity-log", icon: (p) => <History {...p} />, permission: PERMISSIONS.activity.view },
  { label: "Settings", href: "/settings", icon: (p) => <Settings {...p} /> },
  { label: "Help Centre", href: "/help", icon: (p) => <LifeBuoy {...p} /> },
];

// Sidebar layout: hrefs point into NAV_ITEMS, so permissions stay in one place.
export type NavEntry =
  | { kind: "item"; href: string }
  | { kind: "divider" }
  | { kind: "group"; label: string; icon: NavItem["icon"]; children: NavGroupChild[] };

export type NavGroupChild = { kind: "item"; href: string } | { kind: "heading"; label: string };

export const NAV_LAYOUT: NavEntry[] = [
  { kind: "item", href: "/" },
  { kind: "item", href: "/orders" },
  { kind: "item", href: "/messages" },
  { kind: "item", href: "/payments" },
  { kind: "item", href: "/customers" },
  { kind: "item", href: "/businesses" },
  {
    kind: "group",
    label: "Catalogue",
    icon: (p) => <Package {...p} />,
    children: [
      { kind: "item", href: "/products" },
      { kind: "item", href: "/categories" },
      { kind: "item", href: "/inventory" },
      { kind: "item", href: "/tags" },
    ],
  },
  { kind: "divider" },
  {
    kind: "group",
    label: "Online store",
    icon: (p) => <Store {...p} />,
    children: [
      { kind: "item", href: "/storefront" },
      { kind: "item", href: "/seo" },
      { kind: "heading", label: "Marketing" },
      { kind: "item", href: "/campaigns" },
    ],
  },
  { kind: "item", href: "/channel-sync" },
  { kind: "item", href: "/reports" },
  { kind: "item", href: "/activity-log" },
  { kind: "divider" },
  { kind: "item", href: "/settings" },
  { kind: "item", href: "/help" },
];

/** Nav items the user may open, given useMyAccess().can. */
export function visibleNavItems(can: (permission: PermissionCheck) => boolean): NavItem[] {
  return NAV_ITEMS.filter((item) => !item.permission || can(item.permission));
}

export function isNavItemActive(item: Pick<NavItem, "href" | "activeMatch">, pathname: string): boolean {
  const { href, activeMatch } = item;
  if (href === "/") return pathname === "/";
  const prefixes = [href, ...(activeMatch ?? [])];
  return prefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

// Pages with their own side menu, where the full app sidebar crowds it.
export const SIDEBAR_AUTO_COLLAPSE_PATHS = ["/settings"];

export function isSidebarAutoCollapsed(pathname: string): boolean {
  return SIDEBAR_AUTO_COLLAPSE_PATHS.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}
