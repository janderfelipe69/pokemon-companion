"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, Menu } from "lucide-react";
import { GUILD } from "@/config/guild";
import { NAV_GROUPS, allNav } from "@/config/navigation";
import { TypeStrip } from "@/components/ui/TypeStrip";
import type { GuildEmblem } from "@/lib/guild/guildEmblem";
import { Logo } from "./Logo";

/** O item do menu que corresponde à página atual (o de endereço mais longo que combina). */
function currentItem(pathname: string) {
  return allNav
    .filter((item) => (item.href === "/" ? pathname === "/" : pathname === item.href || pathname.startsWith(`${item.href}/`)))
    .sort((a, b) => b.href.length - a.href.length)[0];
}

export function Header({ onOpenMenu, emblem }: { onOpenMenu: () => void; emblem: GuildEmblem }) {
  const pathname = usePathname();
  const current = currentItem(pathname);
  const group = NAV_GROUPS.find((g) => g.key === current?.group);
  const Icon = current?.icon;

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-line bg-ink/85 px-4 backdrop-blur-md sm:px-8">
      <TypeStrip className="absolute inset-x-0 top-0 h-0.5" />
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="Abrir menu"
          className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-line bg-panel text-fg hover:border-gold/50 hover:text-gold lg:hidden"
        >
          <Menu className="size-5" aria-hidden />
        </button>
        <div className="min-w-0 lg:hidden">
          <Logo emblem={emblem} />
        </div>
        {/* No computador a marca já está no menu: aqui vai o caminho da página. */}
        <nav aria-label="Você está em" className="hidden items-center gap-2 text-sm lg:flex">
          <span className="text-muted">{group?.label ?? GUILD.name}</span>
          {current && current.href !== "/" && (
            <>
              <ChevronRight className="size-4 text-line-strong" aria-hidden />
              {Icon && <Icon className="size-4 text-gold" aria-hidden />}
              <span className="font-semibold text-fg">{current.label}</span>
            </>
          )}
        </nav>
      </div>

      {emblem.banner && emblem.level !== null && (
        <Link href="/guilda" className="hidden shrink-0 items-center gap-2 rounded-full border border-gold/40 bg-gold/10 py-1 pl-1 pr-3 text-xs font-semibold text-gold transition-colors hover:border-gold sm:inline-flex" title={`Banner da guilda: ${emblem.banner.name}`}>
          {/* eslint-disable-next-line @next/next/no-img-element -- imagem local pequena e fixa */}
          <img src={emblem.src} alt="" width={24} height={24} className="size-6 rounded-full bg-ink object-contain p-0.5" />
          Guilda nível {emblem.level}
        </Link>
      )}
    </header>
  );
}
