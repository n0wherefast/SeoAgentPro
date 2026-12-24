"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentType } from "react";
import { cn } from "./ui";
import { NAV_GROUPS, SETTINGS_ITEM } from "./navigation";

function NavLink({
  href,
  label,
  icon: Icon,
  active,
}: {
  href: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
        active ? "bg-raised text-ink" : "text-ink-muted hover:bg-raised/60 hover:text-ink"
      )}
    >
      <Icon className={cn("h-4 w-4 shrink-0", active ? "text-accent" : "text-ink-subtle group-hover:text-ink-muted")} />
      <span className="truncate">{label}</span>
    </Link>
  );
}

export const Sidebar = () => {
  const path = usePathname();

  return (
    <aside className="flex w-60 shrink-0 flex-col border-r border-line bg-surface/60">
      <div className="flex h-14 items-center gap-2.5 border-b border-line px-4">
        <span className="flex h-7 w-7 items-center justify-center rounded-md bg-accent text-sm font-bold text-accent-ink">S</span>
        <div className="leading-tight">
          <p className="text-sm font-semibold text-ink">SEO Agent Pro</p>
          <p className="text-[11px] text-ink-subtle">AI SEO audit</p>
        </div>
      </div>

      <nav className="flex flex-1 flex-col gap-5 overflow-y-auto px-3 py-4" aria-label="Navigazione principale">
        {NAV_GROUPS.map((group, i) => (
          <div key={group.label ?? i} className="flex flex-col gap-0.5">
            {group.label && (
              <p className="px-3 pb-1 text-[11px] font-medium uppercase tracking-wider text-ink-subtle">{group.label}</p>
            )}
            {group.items.map((item) => (
              <NavLink key={item.href} {...item} active={path === item.href} />
            ))}
          </div>
        ))}
      </nav>

      <div className="border-t border-line px-3 py-3">
        <NavLink {...SETTINGS_ITEM} active={path === SETTINGS_ITEM.href} />
        <p className="px-3 pt-2 text-[11px] text-ink-subtle">v1.1.0</p>
      </div>
    </aside>
  );
};
