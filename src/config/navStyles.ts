import { cn } from "@/utils/cn";

// "compact" is for secondary menus beside the page, e.g. Settings.
export type NavDensity = "default" | "compact";

export function erpNavRowClass(active: boolean, collapsed: boolean, density: NavDensity = "default") {
  return cn(
    "group flex items-center rounded-lg tracking-tight transition-colors duration-150",
    density === "compact" ? "gap-2 py-1.5 text-xs" : "gap-2.5 py-[7px] text-compact",
    collapsed ? "justify-center px-0" : density === "compact" ? "px-2" : "px-2.5",
    active ? "bg-muted font-semibold text-fg" : "font-medium text-fg/70 hover:bg-muted/60 hover:text-fg",
  );
}

export function erpNavIconClass(active: boolean) {
  return cn(
    "grid h-[18px] w-[18px] shrink-0 place-items-center transition-colors",
    active ? "text-fg" : "text-fg/45 group-hover:text-fg/70",
  );
}
