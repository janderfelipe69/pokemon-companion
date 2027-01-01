"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, ArrowLeftRight, Flag, Home, LogOut, Package, Target, Trophy, Users } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { MedalBell } from "./trade/MedalBell";

const AREAS = [
  { href: "/guilda", label: "Início", icon: Home },
  { href: "/guilda/quadro", label: "Quadro", icon: Trophy },
  { href: "/guilda/troca", label: "Trocas", icon: ArrowLeftRight },
  { href: "/guilda/drops", label: "Drops", icon: Package },
  { href: "/guilda/clones", label: "Clones", icon: Users },
  { href: "/guilda/projetos", label: "Projetos", icon: Target },
  { href: "/guilda/banner", label: "Banner", icon: Flag },
];

/** Faixa no topo da área da guilda: quem está logado, sino, sair e o atalho para cada área. */
export function GuildSessionBar({ name }: { name: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const inTradeChannel = pathname.startsWith("/guilda/troca/");

  async function logout() {
    await fetch("/api/guild/session", { method: "DELETE" }).catch(() => undefined);
    router.refresh(); // o servidor não vê mais o cookie e volta para a tela de entrada
  }

  return (
    <div className="mb-6 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {inTradeChannel ? (
          <Link href="/guilda/troca" className="inline-flex min-h-9 items-center gap-1.5 text-sm text-muted hover:text-fg">
            <ArrowLeft className="size-4" aria-hidden /> Voltar para troca
          </Link>
        ) : (
          <p className="text-sm text-muted">
            Logado como <b className="font-semibold text-gold">{name}</b>
          </p>
        )}
        <div className="flex items-center gap-3">
          <MedalBell />
          <Button size="sm" onClick={() => void logout()}>
            <LogOut className="size-4" aria-hidden /> Sair
          </Button>
        </div>
      </div>
      <nav aria-label="Áreas da guilda" className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <ul className="flex w-max gap-1 rounded-xl border border-line bg-panel p-1 sm:w-full sm:flex-wrap">
          {AREAS.map(({ href, label, icon: Icon }) => {
            const active = href === "/guilda" ? pathname === href : pathname.startsWith(href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-9 items-center gap-2 rounded-lg px-3 text-sm font-medium transition-colors ${active ? "bg-gold text-ink" : "text-muted hover:bg-raised hover:text-fg"}`}
                >
                  <Icon className="size-4" aria-hidden /> {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
