"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, History } from "lucide-react";
import { clearUsage, mostUsed, readUsage, type Usage } from "@/lib/usage";

/** As funcionalidades que ESTE navegador mais abriu. Sem histórico, explica o que vai aparecer. */
export function MostUsed() {
  const [usage, setUsage] = useState<Usage | null>(null);

  useEffect(() => setUsage(readUsage()), []);

  const entries = usage ? mostUsed(usage) : [];

  return (
    <section aria-labelledby="mais-usados">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <div className="flex flex-wrap items-baseline gap-x-3">
          <h2 id="mais-usados" className="text-xl font-bold tracking-tight">
            Mais usados por você
          </h2>
          <p className="text-sm text-muted">Contado só neste navegador</p>
        </div>
        {entries.length > 0 && (
          <button
            type="button"
            onClick={() => {
              clearUsage();
              setUsage({});
            }}
            className="min-h-9 text-sm text-muted hover:text-gold"
          >
            Limpar histórico
          </button>
        )}
      </div>

      {usage === null ? (
        <div aria-hidden className="h-[4.5rem]" />
      ) : entries.length === 0 ? (
        <p className="flex min-h-[4.5rem] items-center gap-3 rounded-2xl border border-dashed border-line-strong px-4 py-3 text-sm text-muted">
          <History className="size-5 shrink-0 text-gold" aria-hidden />
          Conforme você usar o site, os atalhos que mais abre aparecem aqui.
        </p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {entries.map(({ item: { href, label, icon: Icon }, visits }) => (
            <li key={href}>
              <Link href={href} className="group flex min-h-[4.5rem] items-center gap-3 rounded-2xl border border-gold/25 bg-gradient-to-br from-gold/10 to-panel px-4 py-3 transition-colors hover:border-gold/60">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-gold text-ink">
                  <Icon className="size-5" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{label}</span>
                  <span className="block text-xs text-muted">
                    {visits} {visits === 1 ? "acesso" : "acessos"}
                  </span>
                </span>
                <ArrowUpRight className="size-4 shrink-0 text-muted group-hover:text-gold" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
