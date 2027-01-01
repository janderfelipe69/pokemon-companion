import type { ReactNode } from "react";
import { NAV_GROUPS, allNav } from "@/config/navigation";
import { Pokeball } from "./Pokeball";

type PageHeaderProps = {
  title: string;
  description?: string;
  badge?: ReactNode;
  /** Endereço da página no menu: dá o ícone e o nome da categoria. */
  href?: string;
};

export function PageHeader({ title, description, badge, href }: PageHeaderProps) {
  const item = allNav.find((i) => i.href === href);
  const group = NAV_GROUPS.find((g) => g.key === item?.group);
  const Icon = item?.icon;
  return (
    <header className="relative mb-6 border-b border-line pb-5 sm:mb-8 sm:pb-6">
      {/* Marca d'água: uma Pokébola só de contorno, quase invisível, atrás do título. */}
      <Pokeball variant="line" className="pointer-events-none absolute -top-4 right-0 hidden size-28 text-gold/[0.07] sm:block" />
      <div className="relative flex items-start gap-4">
        {Icon && (
          <span className="mt-1 flex size-12 shrink-0 items-center justify-center rounded-2xl bg-gold/10 text-gold ring-1 ring-gold/25 max-sm:hidden">
            <Icon className="size-6" aria-hidden />
          </span>
        )}
        <div className="min-w-0">
          {group && <p className="text-xs font-semibold text-teal">{group.label}</p>}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <h1 className="text-[1.75rem] font-bold leading-tight tracking-tight sm:text-4xl">{title}</h1>
            {badge}
          </div>
          {description && <p className="mt-2 max-w-2xl text-[15px] text-muted sm:text-base">{description}</p>}
        </div>
      </div>
      <span aria-hidden className="absolute -bottom-px left-0 h-0.5 w-20 bg-gradient-to-r from-gold to-teal" />
    </header>
  );
}
