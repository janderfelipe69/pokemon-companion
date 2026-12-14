"use client";

import { useMemo } from "react";
import { Badge } from "@/components/ui/Badge";
import { Dialog } from "@/components/ui/Dialog";
import type { BankSource } from "@/lib/guild/bank";
import { GUILD_RULES, type Board } from "@/lib/guild/board";
import { computeMemberHistory, type HistoryMonth, type HistoryWeek } from "@/lib/guild/memberHistory";

const fmtDay = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
const signed = (n: number) => (n > 0 ? `+${n}` : String(n));
const tone = (n: number) => (n > 0 ? "text-teal" : n < 0 ? "text-red-400" : "text-muted");

function Chip({ label, value, className = "" }: { label: string; value: string; className?: string }) {
  return (
    <div className="rounded-lg border border-line bg-raised px-3 py-2">
      <p className="text-xs text-muted">{label}</p>
      <p className={`text-lg font-semibold tabular-nums ${className}`}>{value}</p>
    </div>
  );
}

function WeekTable({ weeks }: { weeks: HistoryWeek[] }) {
  const goal = GUILD_RULES.goal;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[520px] text-left text-sm">
        <thead>
          <tr className="border-b border-line text-xs text-muted">
            <th className="py-2 pr-3 font-medium">Semana</th>
            <th className="px-2 py-2 text-right font-medium">Diárias</th>
            <th className="px-2 py-2 text-right font-medium">Doações</th>
            <th className="px-2 py-2 text-right font-medium">Total</th>
            <th className="px-2 py-2 font-medium">Meta {goal}</th>
            <th className="px-2 py-2 text-right font-medium">Saldo</th>
            <th className="py-2 pl-2 text-right font-medium">Banco</th>
          </tr>
        </thead>
        <tbody>
          {weeks.map((w) => (
            <tr key={w.start} className="border-b border-line/60">
              <td className="py-2 pr-3">
                <span className="tabular-nums">
                  {fmtDay(w.start)} a {fmtDay(w.end)}
                </span>
                {w.open && (
                  <span className="ml-2">
                    <Badge tone="gold">em andamento</Badge>
                  </span>
                )}
              </td>
              <td className="px-2 py-2 text-right tabular-nums text-muted">{w.points}</td>
              <td className="px-2 py-2 text-right tabular-nums text-muted">{w.donations}</td>
              <td className="px-2 py-2 text-right font-semibold tabular-nums">{w.total}</td>
              <td className="px-2 py-2">
                <div className="h-2 w-24 overflow-hidden rounded-full bg-ink" role="presentation">
                  <div
                    className={`h-full rounded-full ${w.total >= goal ? "bg-teal" : w.open ? "bg-gold" : "bg-red-400"}`}
                    style={{ width: `${Math.min(100, (w.total / goal) * 100)}%` }}
                  />
                </div>
              </td>
              <td className={`px-2 py-2 text-right tabular-nums ${w.open ? "text-muted" : tone(w.delta)}`}>{w.open ? "–" : signed(w.delta)}</td>
              <td className={`py-2 pl-2 text-right font-semibold tabular-nums ${w.bankAfter === null ? "text-muted" : tone(w.bankAfter)}`}>
                {w.bankAfter === null ? "–" : signed(w.bankAfter)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function MonthSummary({ month }: { month: HistoryMonth }) {
  return (
    <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
      <span className={month.hit ? "font-medium text-teal" : ""}>
        Mês {month.monthTotal}/{GUILD_RULES.monthGoal}
        {month.hit && " ✓"}
      </span>
      <span>
        Banco <b className={`font-semibold ${tone(month.bank)}`}>{signed(month.bank)}</b>
      </span>
      {month.closedWeeks > 0 && (
        <span>
          {month.weeksHit}/{month.closedWeeks} {month.closedWeeks === 1 ? "semana" : "semanas"} na meta
        </span>
      )}
    </p>
  );
}

type Props = {
  /** Nome do membro aberto (null = janela fechada). */
  name: string | null;
  board: Board;
  history: BankSource[];
  onClose: () => void;
};

/** Histórico de um membro: o mês atual aberto e os meses anteriores recolhidos, cada um com suas semanas. */
export function MemberHistoryDialog({ name, board, history, onClose }: Props) {
  const months = useMemo(() => (name ? computeMemberHistory(name, history) : []), [name, history]);
  const row = name ? board.rows.find((r) => r.name === name) : undefined;
  const [latest, ...older] = months;

  return (
    <Dialog open={name !== null} onClose={onClose} title={name ? `Histórico de ${name}` : "Histórico"}>
      {name && (
        <div className="space-y-5 p-5 sm:p-6">
          <header className="pr-10">
            <h2 className="text-xl font-semibold tracking-tight">{name}</h2>
            {row && (
              <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
                <span>
                  {row.rank} · Nível {row.level}
                </span>
                {row.joinedAt && <span>· Entrou em {`${row.joinedAt.slice(8, 10)}/${row.joinedAt.slice(5, 7)}/${row.joinedAt.slice(0, 4)}`}</span>}
                {row.isNew && <Badge tone="gold">Novato</Badge>}
              </p>
            )}
          </header>

          {row && (
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              <Chip label="Semana atual" value={`${row.total}/${GUILD_RULES.goal}`} className={row.goalHit ? "text-teal" : row.covered ? "text-gold" : ""} />
              <Chip label="Banco do mês" value={signed(row.bank)} className={tone(row.bank)} />
              <Chip label="Mês" value={`${row.monthTotal}/${GUILD_RULES.monthGoal}`} className={row.monthTotal >= GUILD_RULES.monthGoal ? "text-teal" : ""} />
            </div>
          )}

          {months.length === 0 ? (
            <p className="text-sm text-muted">Ainda não há histórico dessa pessoa.</p>
          ) : (
            <>
              <section className="space-y-2">
                <h3 className="text-base font-medium capitalize">{latest.label}</h3>
                <MonthSummary month={latest} />
                <WeekTable weeks={latest.weeks} />
              </section>

              {older.length > 0 && (
                <section className="space-y-2">
                  <h3 className="text-sm font-medium text-muted">Meses anteriores</h3>
                  {older.map((m) => (
                    <details key={m.month} className="rounded-lg border border-line bg-raised/40 px-4 py-3">
                      <summary className="cursor-pointer text-sm font-medium capitalize">
                        {m.label}
                        <span className={`ml-3 font-normal tabular-nums ${m.hit ? "text-teal" : "text-muted"}`}>
                          {m.monthTotal}/{GUILD_RULES.monthGoal}
                          {m.hit && " ✓"}
                        </span>
                        <span className={`ml-3 font-normal tabular-nums ${tone(m.bank)}`}>banco {signed(m.bank)}</span>
                      </summary>
                      <div className="mt-3 space-y-2">
                        <MonthSummary month={m} />
                        <WeekTable weeks={m.weeks} />
                      </div>
                    </details>
                  ))}
                </section>
              )}
            </>
          )}

          <p className="text-xs text-muted">
            A semana vai de segunda a domingo. Saldo = total da semana - {GUILD_RULES.goal}. O banco soma os saldos das semanas fechadas do mês e zera todo mês
            (ou se a pessoa sair da guilda). A semana em andamento ainda não entra no banco.
          </p>
        </div>
      )}
    </Dialog>
  );
}
