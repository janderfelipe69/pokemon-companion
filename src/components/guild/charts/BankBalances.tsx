"use client";

import { useState } from "react";
import { Notice } from "@/components/ui/Notice";
import { GUILD_RULES, type Board, type BoardRow } from "@/lib/guild/board";
import { Legend, TipRow, Toggle, useTooltip } from "../dashboardCharts";
import { byName, fmtDay, signed } from "../dashboard/shared";
import { Histogram, type Band } from "./Histogram";
import type { Selection } from "./types";

const POSITIVE = "#43d0b4";
const NEGATIVE = "#f87171";
const EDGE = 6;

/** Gráfico 4: saldo de cada membro no banco do mês, positivos para a direita e negativos para a esquerda. */
export function BankBalances({ board, onSelect, onSelectMember }: { board: Board; onSelect: (s: Selection) => void; onSelectMember: (name: string) => void }) {
  const [view, setView] = useState<"edges" | "all">("edges");
  const { bind, tooltip } = useTooltip();
  const rows = board.rows;
  const goal = GUILD_RULES.goal;

  if (!board.bank || board.bank.closedWeeks.length === 0) {
    return <Notice tone="info">Ainda não há semana fechada com exportação neste mês, então todos os saldos estão em zero. O gráfico aparece depois da primeira semana fechada.</Notice>;
  }

  const sorted = [...rows].sort((a, b) => b.bank - a.bank || byName(a, b));
  const positive = sorted.filter((r) => r.bank > 0);
  const negative = sorted.filter((r) => r.bank < 0);
  const shown: BoardRow[] = view === "all" ? sorted : [...positive.slice(0, EDGE), ...negative.slice(-EDGE)];
  const limit = Math.max(1, ...rows.map((r) => Math.abs(r.bank)));

  const bands: Band[] = [
    { label: `+${goal} ou mais`, color: POSITIVE, test: (r) => r.bank >= goal },
    { label: `+1 a +${goal - 1}`, color: "#2a9d8a", test: (r) => r.bank > 0 && r.bank < goal },
    { label: "zerado", color: "#9aa2b9", test: (r) => r.bank === 0 },
    { label: `-1 a -${goal - 1}`, color: "#c25b62", test: (r) => r.bank < 0 && r.bank > -goal },
    { label: `-${goal} ou menos`, color: NEGATIVE, test: (r) => r.bank <= -goal },
  ];

  return (
    <div className="space-y-4">
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          { label: "Saldo somado", value: signed(board.totals.bank) },
          { label: "Positivos", value: positive.length },
          { label: "Zerados", value: rows.length - positive.length - negative.length },
          { label: "Negativos", value: negative.length },
        ].map((s) => (
          <div key={s.label} className="rounded-xl border border-line bg-sunken px-3 py-2">
            <dt className="text-xs text-muted">{s.label}</dt>
            <dd className="text-xl font-bold tabular-nums">{s.value}</dd>
          </div>
        ))}
      </dl>
      <p className="text-xs text-muted">
        Semanas fechadas na conta: {board.bank.closedWeeks.map((w) => fmtDay(w.start)).join(", ")}.
        {board.bank.missingWeeks.length > 0 && ` Sem exportação: ${board.bank.missingWeeks.map(fmtDay).join(", ")}.`}
      </p>

      <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Legend items={[{ label: "negativo", color: NEGATIVE }, { label: "positivo", color: POSITIVE }]} />
            <Toggle label="Membros mostrados" options={[{ id: "edges", label: "Extremos" }, { id: "all", label: `Todos (${rows.length})` }]} value={view} onChange={setView} />
          </div>
          {shown.length === 0 ? (
            <p className="text-sm text-muted">Todos os saldos estão em zero.</p>
          ) : (
            <ul className="space-y-1">
              {shown.map((r) => (
                <li key={r.name}>
                  <button
                    type="button"
                    onClick={() => onSelectMember(r.name)}
                    aria-label={`${r.name}: banco ${signed(r.bank)}`}
                    className="grid w-full grid-cols-[6.5rem_1fr_3rem] items-center gap-2 rounded-lg px-1 py-1 text-left hover:bg-raised"
                    {...bind(
                      <>
                        <b>{r.name}</b>
                        <TipRow label="Banco do mês" value={signed(r.bank)} />
                        {board.bank!.byMember.get(r.name)?.weeks.map((w) => <TipRow key={w.start} label={`Semana ${fmtDay(w.start)}`} value={`${w.total} (${signed(w.delta)})`} />)}
                      </>,
                    )}
                  >
                    <span className="truncate text-sm">{r.name}</span>
                    <span className="relative block h-3.5 rounded bg-ink">
                      <span aria-hidden className="absolute inset-y-0 left-1/2 border-l border-line-strong" />
                      <span className="pb-grow-x absolute inset-y-0 rounded" style={{ width: `${(Math.abs(r.bank) / limit) * 50}%`, [r.bank >= 0 ? "left" : "right"]: "50%", background: r.bank >= 0 ? POSITIVE : NEGATIVE }} />
                    </span>
                    <b className={`text-right text-sm tabular-nums ${r.bank > 0 ? "text-teal" : r.bank < 0 ? "text-red-400" : "text-muted"}`}>{signed(r.bank)}</b>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div>
          <h4 className="mb-2 text-sm font-semibold">Distribuição dos saldos</h4>
          <Histogram rows={rows} bands={bands} context="banco" onSelect={onSelect} />
        </div>
      </div>
      {tooltip}
    </div>
  );
}
