import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { NavItem } from "@/config/navigation";

const accents = {
  gold: {
    tile: "bg-gold/10 text-gold ring-gold/25",
    border: "hover:border-gold/50 hover:shadow-[0_0_30px_-12px_rgba(242,184,75,0.55)]",
    action: "group-hover:text-gold",
  },
  teal: {
    tile: "bg-teal/10 text-teal ring-teal/25",
    border: "hover:border-teal/50 hover:shadow-[0_0_30px_-12px_rgba(67,208,180,0.55)]",
    action: "group-hover:text-teal",
  },
} as const;

export type Accent = keyof typeof accents;

/** Cartão de acesso: ícone, nome, descrição e a indicação "Abrir". No celular vira uma linha compacta. */
export function HomeShortcut({ item, accent }: { item: NavItem; accent: Accent }) {
  const { href, label, description, icon: Icon } = item;
  const a = accents[accent];
  return (
    <Link
      href={href}
      className={`group flex h-full items-center gap-4 rounded-2xl border border-line bg-panel p-4 shadow-card transition-colors hover:bg-raised sm:flex-col sm:items-stretch sm:p-5 motion-safe:transition-[transform,background-color,border-color,box-shadow] motion-safe:hover:-translate-y-0.5 ${a.border}`}
    >
      <span className={`flex size-12 shrink-0 items-center justify-center rounded-xl ring-1 ${a.tile}`}>
        <Icon className="size-6" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-base font-semibold tracking-tight sm:text-lg">{label}</span>
        <span className="mt-0.5 block text-sm text-muted">{description}</span>
      </span>
      <span className={`flex shrink-0 items-center gap-1.5 text-sm font-semibold text-muted sm:border-t sm:border-line sm:pt-3 ${a.action}`}>
        <span className="hidden sm:inline">Abrir</span>
        <ArrowRight className="size-4 transition-transform motion-safe:group-hover:translate-x-1" aria-hidden />
      </span>
    </Link>
  );
}
