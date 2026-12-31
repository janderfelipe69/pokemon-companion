"use client";

import { useState } from "react";
import type { Board } from "@/lib/guild/board";
import { Donut, Legend, TipRow, Toggle, useTooltip } from "../dashboardCharts";
import { DONATIONS_COLOR, POINTS_COLOR, fmtDay } from "../dashboard/shared";
import type { Week } from "./data";
import type { Metric } from "./types";

const percent = (part: number, total: number) => (total ? Math.round((part / total) * 100) : 0);

/** Gráfico 2: quanto vem das diárias e quanto das doações, na semana e no mês. */
export function PointsSplit({ board, weeks, onCompare }: { board: Board; weeks: Week[]; onCompare: (metric: Metric) => void }) {
  const [scope, setScope] = useState<"week" | "month">("week");
  const { bind, tooltip } = useTooltip();
  const monthWeeks = weeks.filter((w) => w.month === board.bank?.month && !w.missing);
  const sum = (key: "points" | "donations") => (scope === "week" ? board.totals[key] : monthWeeks.reduce((a, w) => a + w[key], 0));
  const points = sum("points");
  const donations = sum("donations");
  const total = points + donations;
  const biggest = Math.max(1, ...monthWeeks.map((w) => w.total));
  let running = 0;

  const parts = [
    { id: "points" as const, label: "Diárias", value: points, color: POINTS_COLOR },
    { id: "donations" as const, label: "Doações", value: donations, color: DONATIONS_COLOR },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Legend items={parts.map((p) => ({ label: p.label, color: p.color }))} />
        <Toggle label="Período" options={[{ id: "week", label: "Semana atual" }, { id: "month", label: "Acumulado do mês" }]} value={scope} onChange={setScope} />
      </div>

      <div className="grid items-center gap-5 md:grid-cols-[auto_1fr]">
        <div className="flex justify-center">
          <Donut size={168} stroke={20} slices={parts.map((p) => ({ label: p.label, value: p.value, color: p.color }))} label={`${points} pontos de diárias e ${donations} de doações`}>
            <span className="text-3xl font-bold tabular-nums">{total}</span>
            <span className="text-xs text-muted">{scope === "week" ? "na semana" : "no mês"}</span>
          </Donut>
        </div>
        <ul className="grid gap-3 sm:grid-cols-2">
          {parts.map((p) => (
            <li key={p.id}>
              <button type="button" onClick={() => onCompare(p.id)} className="w-full rounded-xl border border-line bg-sunken p-4 text-left transition-colors hover:border-gold/50 hover:bg-raised">
                <span className="flex items-center gap-2 text-sm text-muted">
                  <span aria-hidden className="size-2.5 rounded-full" style={{ background: p.color }} />
                  {p.label}
                </span>
                <span className="mt-1 block text-3xl font-bold tabular-nums">{p.value}</span>
                <span className="block text-sm font-semibold" style={{ color: p.color }}>
                  {percent(p.value, total)}% do total
                </span>
                <span className="mt-2 block text-xs text-muted">Comparar os membros por {p.label.toLowerCase()}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      {monthWeeks.length > 0 && (
        <div>
          <h4 className="mb-2 text-sm font-semibold">Semanas do mês e total acumulado</h4>
          <ul className="space-y-2">
            {monthWeeks.map((w) => {
              running += w.total;
              return (
                <li key={w.start} className="grid grid-cols-[3.5rem_1fr_auto] items-center gap-3 text-xs">
                  <span className={w.current ? "font-bold text-gold" : "text-muted"}>{fmtDay(w.start)}</span>
                  <button
                    type="button"
                    className="block h-5 rounded-md bg-ink"
                    aria-label={`Semana de ${fmtDay(w.start)}: ${w.points} de diárias e ${w.donations} de doações`}
                    {...bind(
                      <>
                        <b>Semana de {fmtDay(w.start)}{w.current ? " (atual)" : ""}</b>
                        <TipRow label="Diárias" color={POINTS_COLOR} value={`${w.points} (${percent(w.points, w.total)}%)`} />
                        <TipRow label="Doações" color={DONATIONS_COLOR} value={`${w.donations} (${percent(w.donations, w.total)}%)`} />
                        <TipRow label="Total" value={w.total} />
                      </>,
                    )}
                  >
                    <span className="pb-grow-x flex h-full overflow-hidden rounded-md" style={{ width: `${(w.total / biggest) * 100}%` }}>
                      <span style={{ width: `${percent(w.points, w.total)}%`, background: POINTS_COLOR }} />
                      <span className="flex-1" style={{ background: DONATIONS_COLOR }} />
                    </span>
                  </button>
                  <span className="text-right tabular-nums">
                    <b>{w.total}</b> <span className="text-muted">· acum. {running}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
      {tooltip}
    </div>
  );
}
