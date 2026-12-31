import Link from "next/link";
import type { LucideIcon } from "lucide-react";

export type HomeStat = {
  href: string;
  label: string;
  value: number;
  detail: string;
  icon: LucideIcon;
  /** Classes completas (para o Tailwind enxergar). */
  color: string;
};

/** Números do próprio site (catálogo, medalhas...). Cada um leva à página onde eles estão. */
export function HomeStats({ stats }: { stats: HomeStat[] }) {
  return (
    <section aria-labelledby="em-numeros">
      <h2 id="em-numeros" className="sr-only">
        O site em números
      </h2>
      <ul className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line shadow-card lg:flex">
        {stats.map(({ href, label, value, detail, icon: Icon, color }) => (
          // Com quantidade ímpar, o último ocupa a linha inteira no celular.
          <li key={label} className="flex-1 [&:last-child:nth-child(odd)]:col-span-2">
            <Link href={href} className="block h-full bg-panel p-4 transition-colors hover:bg-raised sm:p-5">
              <span className="flex items-center gap-2 text-sm font-medium text-muted">
                <Icon className={`size-4 shrink-0 ${color}`} aria-hidden />
                {label}
              </span>
              <span className="mt-2 block text-3xl font-bold leading-none tabular-nums">{value.toLocaleString("pt-BR")}</span>
              <span className="mt-1.5 block text-xs text-muted">{detail}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
