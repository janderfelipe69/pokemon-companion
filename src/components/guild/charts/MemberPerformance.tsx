"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { MEMBER_STATUS } from "@/config/guildStatus";
import { GUILD_RULES, type Board, type BoardRow } from "@/lib/guild/board";
import { Legend, TipRow, Toggle, useTooltip } from "../dashboardCharts";
import { DONATIONS_COLOR, POINTS_COLOR, byName, signed, statusOf } from "../dashboard/shared";
import { axis } from "./data";
import type { Metric, Selection } from "./types";

const METRICS = [
  { id: "total", label: "Total" },
  { id: "points", label: "Diárias" },
  { id: "donations", label: "Doações" },
] as const;

const SHOWN = 10;

type Props = { board: Board; metric: Metric; onMetric: (m: Metric) => void; onSelect: (s: Selection) => void; onSelectMember: (name: string) => void };

/** Gráfico 3: membros lado a lado, do maior para o menor, com a meta como referência. */
export function MemberPerformance({ board, metric, onMetric, onSelect, onSelectMember }: Props) {
  const [group, setGroup] = useState<"all" | "above" | "below">("all");
  const [all, setAll] = useState(false);
  const { bind, tooltip } = useTooltip();
  const goal = GUILD_RULES.goal;
  const value = (r: BoardRow) => r[metric];
  // A meta vale para o total; nas partes a referência é a média.
  const reference = metric === "total" ? goal : Math.round(board.rows.reduce((a, r) => a + value(r), 0) / Math.max(1, board.rows.length));
  const referenceName = metric === "total" ? "meta" : "média";

  const ranked = [...board.rows].sort((a, b) => value(b) - value(a) || byName(a, b));
  const list = ranked.filter((r) => (group === "all" ? true : group === "above" ? value(r) >= reference : value(r) < reference));
  const visible = all ? list : list.slice(0, SHOWN);
  const best = ranked.length ? value(ranked[0]!) : 0;
  const { top, ticks } = axis(Math.max(best, reference));
  const pct = (v: number) => `${(v / top) * 100}%`;
  const above = ranked.filter((r) => value(r) >= reference).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Toggle label="Comparar por" options={METRICS} value={metric} onChange={onMetric} />
        <Toggle
          label="Mostrar"
          options={[{ id: "all", label: `Todos (${ranked.length})` }, { id: "above", label: `Na ${referenceName} ou acima (${above})` }, { id: "below", label: `Abaixo (${ranked.length - above})` }]}
          value={group}
          onChange={(g) => {
            setGroup(g);
            setAll(false);
          }}
        />
      </div>
      <Legend items={[...(metric !== "donations" ? [{ label: "diárias", color: POINTS_COLOR }] : []), ...(metric !== "points" ? [{ label: "doações", color: DONATIONS_COLOR }] : []), { label: `${referenceName}: ${reference}`, color: "#e8ebf3", line: true }]} />

      {visible.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line-strong p-4 text-sm text-muted">Ninguém nesse grupo.</p>
      ) : (
        <ol className="space-y-1">
          {visible.map((r) => {
            const diff = value(r) - reference;
            return (
              <li key={r.name}>
                <button
                  type="button"
                  onClick={() => onSelectMember(r.name)}
                  aria-label={`${r.name}: ${value(r)} pontos, ${signed(diff)} em relação à ${referenceName}`}
                  className="grid w-full grid-cols-[6.5rem_1fr_4.5rem] items-center gap-2 rounded-lg px-1 py-1 text-left hover:bg-raised sm:grid-cols-[10rem_1fr_5.5rem] sm:gap-3"
                  {...bind(
                    <>
                      <b>{r.name}</b>
                      <TipRow label="Diárias" color={POINTS_COLOR} value={r.points} />
                      <TipRow label="Doações" color={DONATIONS_COLOR} value={r.donations} />
                      <TipRow label="Total" value={`${r.total} de ${goal}`} />
                      <TipRow label={`Diferença da ${referenceName}`} value={signed(diff)} />
                      <TipRow label="Atrás do 1º" value={best - value(r)} />
                      <TipRow label="Situação" value={MEMBER_STATUS[statusOf(r)].label} />
                    </>,
                  )}
                >
                  <span className="truncate text-sm">{r.name}</span>
                  <span className="relative block h-4 rounded bg-ink">
                    <span className="pb-grow-x absolute inset-y-0 left-0 flex overflow-hidden rounded" style={{ width: pct(value(r)) }}>
                      {metric !== "donations" && <span style={{ width: metric === "total" && r.total ? `${(r.points / r.total) * 100}%` : "100%", background: POINTS_COLOR }} />}
                      {metric !== "points" && <span className="flex-1" style={{ background: DONATIONS_COLOR }} />}
                    </span>
                    <span aria-hidden className="absolute -inset-y-0.5 border-l-2 border-dashed border-fg/80" style={{ left: pct(reference) }} />
                  </span>
                  <span className="text-right text-sm tabular-nums">
                    <b>{value(r)}</b> <span className={`text-xs ${diff >= 0 ? "text-teal" : "text-red-400"}`}>{signed(diff)}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      )}

      <div aria-hidden className="grid grid-cols-[6.5rem_1fr_4.5rem] gap-2 px-1 text-[11px] tabular-nums text-muted sm:grid-cols-[10rem_1fr_5.5rem] sm:gap-3">
        <span />
        <span className="relative h-4">
          {ticks.map((t, i) => (
            <span key={t} className={`absolute ${i === 0 ? "" : i === ticks.length - 1 ? "-translate-x-full" : "-translate-x-1/2"}`} style={{ left: pct(t) }}>
              {t}
            </span>
          ))}
        </span>
      </div>

      <div className="flex flex-wrap gap-2">
        {list.length > SHOWN && (
          <Button size="sm" onClick={() => setAll((v) => !v)}>
            {all ? `Mostrar só ${SHOWN}` : `Mostrar os ${list.length}`}
          </Button>
        )}
        {group !== "all" && list.length > 0 && (
          <Button size="sm" onClick={() => onSelect({ label: `${group === "above" ? `na ${referenceName} ou acima` : `abaixo da ${referenceName}`} (${METRICS.find((m) => m.id === metric)!.label.toLowerCase()})`, names: list.map((r) => r.name) })}>
            Ver estes {list.length} no ranking
          </Button>
        )}
      </div>
      {tooltip}
    </div>
  );
}
