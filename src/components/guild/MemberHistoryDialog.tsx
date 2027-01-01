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

function Chip({ label, value, detail, className = "" }: { label: string; value: string; detail?: string; className?: string }) {
  return (
    <div className="rounded-xl border border-line bg-sunken px-3 py-2.5">
      <p className="text-xs text-muted">{label}</p>
      <p className={`text-xl font-bold tabular-nums ${className}`}>{value}</p>
      {detail && <p className="text-xs text-muted">{detail}</p>}
    </div>
  );
}

/** Uma linha por semana: barra de diárias e doações contra a meta, saldo e banco depois dela. */
function WeekList({ weeks }: { weeks: HistoryWeek[] }) {
  const goal = GUILD_RULES.goal;
  // A mesma escala em todas as semanas do mês, para as barras serem comparáveis.
  const scale = Math.max(goal * 1.25, ...weeks.map((w) => w.total));
  return (
    <ul className="space-y-2">
      {weeks.map((w) => (
        <li key={w.start} className={`rounded-xl border p-3 ${w.open ? "border-gold/40 bg-gold/5" : "border-line bg-sunken"}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-sm font-semibold tabular-nums">
              {fmtDay(w.start)} a {fmtDay(w.end)}
              {w.open && <Badge tone="gold">em andamento</Badge>}
            </span>
            <span className="text-sm tabular-nums">
              <b className={`text-lg ${w.total >= goal ? "text-teal" : w.open ? "text-gold" : "text-red-400"}`}>{w.total}</b>
              <span className="text-muted">/{goal}</span>
            </span>
          </div>
          <div className="relative mt-2 h-2.5 overflow-hidden rounded-full bg-ink" role="img" aria-label={`${w.points} pontos de diárias e ${w.donations} de doações, meta ${goal}`}>
            <span className="absolute inset-y-0 left-0 flex" style={{ width: `${Math.min(100, (w.total / scale) * 100)}%` }}>
              <span style={{ width: `${w.total ? (w.points / w.total) * 100 : 0}%` }} className="bg-teal" />
              <span className="flex-1 bg-amber-300" />
            </span>
            <span className="absolute inset-y-0 w-0.5 bg-fg" style={{ left: `${(goal / scale) * 100}%` }} />
          </div>
          <dl className="mt-2 grid grid-cols-4 gap-2 text-sm">
            {[
              { label: "Diárias", value: String(w.points), color: "" },
              { label: "Doações", value: String(w.donations), color: "" },
              { label: "Saldo", value: w.open ? "–" : signed(w.delta), color: w.open ? "text-muted" : tone(w.delta) },
              { label: "Banco depois", value: w.bankAfter === null ? "–" : signed(w.bankAfter), color: w.bankAfter === null ? "text-muted" : tone(w.bankAfter) },
            ].map((item) => (
              <div key={item.label}>
                <dt className="text-[11px] text-muted">{item.label}</dt>
                <dd className={`font-semibold tabular-nums ${item.color}`}>{item.value}</dd>
              </div>
            ))}
          </dl>
        </li>
      ))}
    </ul>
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
                <h3 className="text-base font-semibold first-letter:uppercase">{latest.label}</h3>
                <MonthSummary month={latest} />
                <p className="flex flex-wrap gap-x-4 text-xs text-muted">
                  <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-teal" /> diárias</span>
                  <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-amber-300" /> doações</span>
                  <span className="flex items-center gap-1.5"><span className="h-3 w-0.5 bg-fg" /> meta</span>
                </p>
                <WeekList weeks={latest.weeks} />
              </section>

              {older.length > 0 && (
                <section className="space-y-2">
                  <h3 className="text-sm font-medium text-muted">Meses anteriores</h3>
                  {older.map((m) => (
                    <details key={m.month} className="rounded-lg border border-line bg-raised/40 px-4 py-3">
                      <summary className="cursor-pointer text-sm font-medium first-letter:uppercase">
                        {m.label}
                        <span className={`ml-3 font-normal tabular-nums ${m.hit ? "text-teal" : "text-muted"}`}>
                          {m.monthTotal}/{GUILD_RULES.monthGoal}
                          {m.hit && " ✓"}
                        </span>
                        <span className={`ml-3 font-normal tabular-nums ${tone(m.bank)}`}>banco {signed(m.bank)}</span>
                      </summary>
                      <div className="mt-3 space-y-2">
                        <MonthSummary month={m} />
                        <WeekList weeks={m.weeks} />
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
