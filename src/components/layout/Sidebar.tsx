"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_GROUPS, adminNav, visibleNav, type NavItem } from "@/config/navigation";
import type { GuildEmblem } from "@/lib/guild/guildEmblem";
import { Logo } from "./Logo";

function NavLink({ item, onNavigate }: { item: NavItem; onNavigate?: () => void }) {
  const pathname = usePathname();
  // "/guilda" também vale para as páginas dentro dela, mas não para o quadro do admin ("/quadro-guilda").
  const active = item.href === "/" ? pathname === "/" : pathname === item.href || pathname.startsWith(`${item.href}/`);
  const Icon = item.icon;

  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={`group relative flex min-h-11 items-center gap-3 rounded-xl px-2.5 py-1.5 lg:min-h-10 lg:py-1 text-sm font-medium transition-colors ${
        active
          ? "bg-gradient-to-r from-gold/15 to-gold/5 text-fg ring-1 ring-inset ring-gold/25 before:absolute before:inset-y-2.5 before:-left-3 before:w-1 before:rounded-r-full before:bg-gold"
          : "text-muted hover:bg-raised hover:text-fg"
      }`}
    >
      <span className={`flex size-8 shrink-0 items-center justify-center rounded-lg transition-colors ${active ? "bg-gold text-ink" : "bg-raised/70 group-hover:text-gold"}`}>
        <Icon className="size-[18px]" aria-hidden />
      </span>
      <span className="min-w-0 flex-1 truncate">{item.label}</span>
    </Link>
  );
}

export function Sidebar({ onNavigate, isAdmin = false, emblem }: { onNavigate?: () => void; isAdmin?: boolean; emblem: GuildEmblem }) {
  const items = visibleNav.filter((item) => !item.adminOnly || isAdmin);
  const loose = items.filter((item) => !item.group);
  const sections = NAV_GROUPS.map((group) => ({ ...group, items: items.filter((item) => item.group === group.key) })).filter((section) => section.items.length > 0);

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 shrink-0 items-center border-b border-line px-4">
        <Logo emblem={emblem} />
      </div>
      <nav aria-label="Navegação principal" className="flex-1 overflow-y-auto overscroll-contain px-3 py-4">
        <div className="flex flex-col gap-0.5">
          {loose.map((item) => (
            <NavLink key={item.href} item={item} onNavigate={onNavigate} />
          ))}
        </div>
        {sections.map((section) => (
          <div key={section.key} role="group" aria-labelledby={`nav-${section.key}`} className="mt-4">
            <p id={`nav-${section.key}`} className="mb-2 flex items-center gap-3 px-2.5 text-xs font-semibold text-muted">
              {section.label}
              <span aria-hidden className="h-px flex-1 bg-line" />
            </p>
            <div className="flex flex-col gap-0.5">
              {section.items.map((item) => (
                <NavLink key={item.href} item={item} onNavigate={onNavigate} />
              ))}
            </div>
          </div>
        ))}
      </nav>
      <div className="shrink-0 border-t border-line px-3 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <NavLink item={adminNav} onNavigate={onNavigate} />
      </div>
    </div>
  );
}
