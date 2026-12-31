import type { ReactNode } from "react";
import { Pokeball } from "./Pokeball";

type PageHeaderProps = {
  title: string;
  description?: string;
  badge?: ReactNode;
};

export function PageHeader({ title, description, badge }: PageHeaderProps) {
  return (
    <header className="relative mb-8 border-b border-line pb-6">
      {/* Marca d'água: uma Pokébola só de contorno, quase invisível, atrás do título. */}
      <Pokeball variant="line" className="pointer-events-none absolute -top-4 right-0 hidden size-28 text-gold/[0.07] sm:block" />
      <div className="relative flex flex-wrap items-center gap-x-3 gap-y-2">
        <h1 className="text-[1.75rem] font-bold leading-tight tracking-tight sm:text-4xl">{title}</h1>
        {badge}
      </div>
      {description && <p className="relative mt-2 max-w-2xl text-[15px] text-muted sm:text-base">{description}</p>}
      <span aria-hidden className="absolute -bottom-px left-0 h-0.5 w-20 bg-gradient-to-r from-gold to-teal" />
    </header>
  );
}
