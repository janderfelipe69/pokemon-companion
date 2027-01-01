import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { MEMBER_STATUS } from "@/config/guildStatus";
import { GUILD_RULES, type BoardRow } from "@/lib/guild/board";
import { statusOf } from "@/lib/guild/memberFilters";

const signed = (n: number) => (n > 0 ? `+${n}` : String(n));

/** A semana da própria pessoa, com os números da última atualização do quadro. Renderizado só no servidor, após o login. */
export function MemberSummary({ row, updatedAt }: { row: BoardRow; updatedAt: string }) {
  const status = MEMBER_STATUS[statusOf(row)];
  const stats = [
    { label: "Semana", value: `${row.total}/${GUILD_RULES.goal}`, detail: `diárias ${row.points}, doações ${row.donations}`, progress: row.total / GUILD_RULES.goal },
    { label: "Banco do mês", value: signed(row.bank), detail: "semanas já fechadas", tone: row.bank > 0 ? "text-teal" : row.bank < 0 ? "text-red-400" : "" },
    { label: "Mês", value: `${row.monthTotal}/${GUILD_RULES.monthGoal}`, detail: "meta mensal", progress: row.monthTotal / GUILD_RULES.monthGoal },
  ];
  return (
    <section aria-labelledby="minha-semana" className="rounded-2xl border border-line bg-panel p-4 shadow-card sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 id="minha-semana" className="text-lg font-semibold">
            {row.name}
          </h2>
          <p className="text-xs text-muted">
            {row.rank} · Nível {row.level} · quadro de {updatedAt}
          </p>
        </div>
        <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${status.badge}`}>{status.label}</span>
      </div>
      <dl className="grid gap-2 sm:grid-cols-3">
        {stats.map((s) => (
          <div key={s.label} className="rounded-xl border border-line bg-sunken px-3.5 py-3">
            <dt className="text-xs text-muted">{s.label}</dt>
            <dd className={`text-2xl font-bold tabular-nums ${s.tone ?? ""}`}>{s.value}</dd>
            <dd className="text-xs text-muted">{s.detail}</dd>
            {s.progress !== undefined && (
              <dd aria-hidden className="mt-2 h-1.5 overflow-hidden rounded-full bg-ink">
                <span className="block h-full rounded-full bg-teal" style={{ width: `${Math.min(100, s.progress * 100)}%` }} />
              </dd>
            )}
          </div>
        ))}
      </dl>
      <Link href="/guilda/quadro" className="mt-3 inline-flex min-h-9 items-center gap-1.5 text-sm font-semibold text-gold hover:underline">
        Ver o quadro e meu histórico <ArrowRight className="size-4" aria-hidden />
      </Link>
    </section>
  );
}
