"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { GUILD_RULES, type Board } from "@/lib/guild/board";
import { Legend, TipRow, Toggle, useTooltip } from "../dashboardCharts";
import { fmtDay, signed } from "../dashboard/shared";
import { axis, guildGoal, type Week } from "./data";
import type { Selection } from "./types";

const COLORS = { hit: "#43d0b4", below: "#6aa8ff", current: "#f2b84b" };

/** Gráfico 1: pontos por semana, a meta de cada uma e a diferença para a anterior. */
export function WeeklyEvolution({ board, weeks, onSelect }: { board: Board; weeks: Week[]; onSelect: (s: Selection) => void }) {
  const [range, setRange] = useState<"recent" | "month">("recent");
  const [picked, setPicked] = useState<string | null>(null);
  const { bind, tooltip } = useTooltip();
  const scroller = useRef<HTMLDivElement>(null);

  const shown = range === "month" ? weeks.filter((w) => w.month === board.bank?.month) : weeks.slice(-12);

  // Em tela estreita a rolagem começa na semana mais recente.
  useEffect(() => {
    if (scroller.current) scroller.current.scrollLeft = scroller.current.scrollWidth;
  }, [shown.length]);

  if (shown.length === 0) return <p className="text-sm text-muted">A data desta exportação é inválida: não há como montar as semanas.</p>;

  const { top, ticks } = axis(Math.max(...shown.map((w) => Math.max(w.total, guildGoal(w)))) * 1.08);
  const pct = (v: number) => `${(v / top) * 100}%`;
  const previousOf = (w: Week) => weeks.slice(0, weeks.indexOf(w)).reverse().find((p) => !p.missing);
  const detail = shown.find((w) => w.start === picked && !w.missing) ?? shown[shown.length - 1]!;
  const previous = previousOf(detail);
  const below = board.rows.filter((r) => detail.byMember.has(r.name) && detail.byMember.get(r.name)! < GUILD_RULES.goal).map((r) => r.name);
  const hitCount = [...detail.byMember.values()].filter((t) => t >= GUILD_RULES.goal).length;
  const colorOf = (w: Week) => (w.current ? COLORS.current : w.total >= guildGoal(w) ? COLORS.hit : COLORS.below);
  const deltaText = (w: Week) => {
    const p = previousOf(w);
    return p ? `${signed(w.total - p.total)} vs ${fmtDay(p.start)}${w.current ? " (parcial)" : ""}` : "sem semana anterior";
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Legend items={[{ label: "bateu a meta", color: COLORS.hit }, { label: "abaixo", color: COLORS.below }, { label: "semana atual", color: COLORS.current }, { label: "meta da semana", color: "#e8ebf3", line: true }]} />
        <Toggle label="Período" options={[{ id: "recent", label: "Últimas 12" }, { id: "month", label: "Este mês" }]} value={range} onChange={setRange} />
      </div>

      <div className="flex gap-2">
        <div aria-hidden className="relative h-56 w-10 shrink-0 text-right text-[11px] tabular-nums text-muted">
          {ticks.map((t) => (
            <span key={t} className="absolute right-0 translate-y-1/2" style={{ bottom: pct(t) }}>
              {t}
            </span>
          ))}
        </div>
        <div ref={scroller} className="min-w-0 flex-1 overflow-x-auto pb-1">
          <div style={{ minWidth: `${shown.length * 3.5}rem` }}>
            <div className="relative h-56 border-b border-line">
              {ticks.slice(1).map((t) => (
                <span key={t} aria-hidden className="absolute inset-x-0 border-t border-line/50" style={{ bottom: pct(t) }} />
              ))}
              <div className="absolute inset-0 flex justify-around">
                {shown.map((w) =>
                  w.missing ? (
                    <span key={w.start} className="flex h-full max-w-24 flex-1 items-end justify-center pb-2 text-[11px] text-muted">
                      sem dados
                    </span>
                  ) : (
                    <button
                      key={w.start}
                      type="button"
                      onClick={() => setPicked(w.start)}
                      aria-pressed={detail.start === w.start}
                      aria-label={`Semana de ${fmtDay(w.start)}: ${w.total} pontos, meta ${guildGoal(w)}`}
                      className={`relative h-full max-w-24 flex-1 rounded-t-lg ${detail.start === w.start ? "bg-raised/70" : "hover:bg-raised/40"}`}
                      {...bind(
                        <>
                          <b>Semana de {fmtDay(w.start)}{w.current ? " (atual)" : ""}</b>
                          <TipRow label="Pontos" value={w.total} />
                          <TipRow label="Meta" value={guildGoal(w)} />
                          <TipRow label="Diferença da meta" value={signed(w.total - guildGoal(w))} />
                          <TipRow label="Variação" value={deltaText(w)} />
                        </>,
                      )}
                    >
                      <span className="pb-grow absolute inset-x-[18%] bottom-0 rounded-t-md" style={{ height: pct(w.total), background: colorOf(w) }} />
                      <span aria-hidden className="absolute inset-x-[8%] border-t-2 border-dashed border-fg/80" style={{ bottom: pct(guildGoal(w)) }} />
                      <span className="absolute inset-x-0 mb-1 text-center text-xs font-bold tabular-nums" style={{ bottom: pct(w.total) }}>
                        <span className="rounded bg-panel/90 px-1">{w.total}</span>
                      </span>
                    </button>
                  ),
                )}
              </div>
            </div>
            <div aria-hidden className="mt-1.5 flex justify-around text-center text-[11px]">
              {shown.map((w) => (
                <span key={w.start} className={`max-w-24 flex-1 ${w.current ? "font-bold text-gold" : "text-muted"}`}>
                  {fmtDay(w.start)}
                  {w.current && <span className="block leading-tight">atual</span>}
                  {w.incomplete && <span className="block leading-tight" title="A última exportação foi antes do domingo">parcial</span>}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-3 rounded-xl border border-line bg-sunken p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-center" aria-live="polite">
        <div className="text-sm">
          <p className="mb-1 font-semibold">
            Semana de {fmtDay(detail.start)}
            {detail.current ? " (em andamento)" : ""}
          </p>
          <TipRow label="Pontos" value={detail.total} />
          <TipRow label="Meta" value={`${guildGoal(detail)} (${detail.byMember.size} membros)`} />
        </div>
        <div className="text-sm">
          <TipRow label="Diferença da meta" value={signed(detail.total - guildGoal(detail))} />
          <TipRow label="Variação" value={previous ? deltaText(detail) : "sem semana anterior"} />
          <TipRow label={`Fizeram ${GUILD_RULES.goal} ou mais`} value={`${hitCount} de ${detail.byMember.size}`} />
        </div>
        <Button size="sm" disabled={below.length === 0} onClick={() => onSelect({ label: `abaixo de ${GUILD_RULES.goal} na semana de ${fmtDay(detail.start)}`, names: below })}>
          Ver quem {detail.current ? "está" : "ficou"} abaixo ({below.length})
        </Button>
      </div>
      {weeks.filter((w) => !w.missing).length < 2 && <p className="text-xs text-muted">Só há dados da semana atual. A comparação aparece quando houver exportações de outras semanas.</p>}
      {tooltip}
    </div>
  );
}
