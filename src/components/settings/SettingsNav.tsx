import { useNavigate } from "react-router-dom";
import Link from "@/components/ui/Link";
import { SingleSelect } from "@/components/ui/SingleSelect";
import { erpNavIconClass, erpNavRowClass } from "@/config/navStyles";
import { settingsNavMeta, settingsNavPath, type SettingsNavGroup, type SettingsNavItem } from "@/config/settingsTabs";
import { cn } from "@/utils/cn";

interface SettingsNavProps {
  // Already filtered to what this member may open.
  groups: SettingsNavGroup[];
  isActive: (item: SettingsNavItem) => boolean;
  className?: string;
}

/** Grouped settings menu; a dropdown on phones, where a column won't fit. */
export function SettingsNav({ groups, isActive, className }: SettingsNavProps) {
  const navigate = useNavigate();
  const items = groups.flatMap((g) => g.items);
  const current = items.find(isActive);

  return (
    <div className={className}>
      <SingleSelect
        className="lg:hidden"
        aria-label="Settings section"
        value={current ? settingsNavPath(current) : ""}
        onChange={navigate}
        options={groups.flatMap((g) =>
          g.items.map((item) => {
            const { label, available } = settingsNavMeta(item);
            return { value: settingsNavPath(item), label: `${g.label} · ${label}${available ? "" : " (soon)"}` };
          }),
        )}
      />

      <nav aria-label="Settings" className="hidden space-y-5 lg:block">
        {groups.map((group) => (
          <div key={group.label}>
            <p className="px-2.5 pb-1 text-2xs font-semibold tracking-wide text-fg/45 uppercase">{group.label}</p>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const { label, icon, available } = settingsNavMeta(item);
                const active = isActive(item);
                return (
                  <li key={settingsNavPath(item)}>
                    <Link
                      href={settingsNavPath(item)}
                      aria-current={active ? "page" : undefined}
                      className={cn(erpNavRowClass(active, false), !available && !active && "text-fg/45")}
                    >
                      <span className={erpNavIconClass(active)} aria-hidden="true">
                        {icon?.({ className: "h-[15px] w-[15px]" })}
                      </span>
                      <span className="min-w-0 flex-1 truncate">{label}</span>
                      {available ? null : <span className="text-3xs font-medium text-fg/40 uppercase">Soon</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
    </div>
  );
}
