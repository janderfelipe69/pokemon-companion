import { Card } from "@/components/ui/Card";
import { DataTable } from "@/components/ui/DataTable";
import { Notice } from "@/components/ui/Notice";
import { MEMBER_STATUS } from "@/config/guildStatus";
import { GUILD_RULES, type Board, type BoardRow } from "@/lib/guild/board";

const fmtDay = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
const signed = (n: number) => (n > 0 ? `+${n}` : String(n));
const tone = (n: number) => (n > 0 ? "text-teal" : n < 0 ? "text-red-400" : "text-muted");

type Status = { label: string; className: string; order: number };

function statusOf(r: BoardRow): Status {
  const status = (key: keyof typeof MEMBER_STATUS, order: number): Status => ({ label: MEMBER_STATUS[key].label, className: MEMBER_STATUS[key].badge, order });
  if (r.atRisk) return status("risk", 0);
  if (r.covered) return status("covered", 1);
  if (r.goalHit) return status("hit", 3);
  return status("going", 2);
}

/**
 * Visão do administrador: como está cada membro no mês (banco, semanas fechadas e semana em curso).
 * Usa o mesmo cálculo da imagem, então os números sempre batem.
 */
export function GuildBankPanel({ board }: { board: Board }) {
  const bank = board.bank;
  if (!bank) return null;

  const weeks = bank.closedWeeks;
  const rows = [...board.rows].sort((a, b) => statusOf(a).order - statusOf(b).order || a.bank + a.total - (b.bank + b.total));
  const weekDelta = (name: string, start: string) => bank.byMember.get(name)?.weeks.find((w) => w.start === start);

  return (
    <Card className="space-y-4">
      <div>
        <h2 className="text-lg font-medium">Banco de pontos de {bank.monthLabel}</h2>
        <p className="mt-1 text-sm text-muted">
          O que passa de {GUILD_RULES.goal} na semana vai pro banco e cobre semanas abaixo da meta. O banco zera todo mês.
          Semana em curso: {fmtDay(bank.currentWeek.start)} a {fmtDay(bank.currentWeek.end)} (ainda não entra no banco).
        </p>
      </div>

      {(weeks.some((w) => w.incomplete) || bank.missingWeeks.length > 0) && (
        <Notice tone="warning">
          <ul className="space-y-1">
          {weeks
            .filter((w) => w.incomplete)
            .map((w) => (
              <li key={w.start}>
                Semana de {fmtDay(w.start)}: a última exportação foi antes do domingo ({w.lastExportedAt}). Os pontos do fim da semana podem ter
                ficado de fora.
              </li>
            ))}
          {bank.missingWeeks.map((start) => (
            <li key={start}>Semana de {fmtDay(start)}: nenhuma exportação na pasta. Ninguém ganhou nem perdeu banco nela.</li>
          ))}
          </ul>
        </Notice>
      )}

      <DataTable minWidth="min-w-[820px]">
          <thead>
            <tr>
              <th className="py-2 pr-3 font-medium">Membro</th>
              {weeks.map((w) => (
                <th key={w.start} className="px-2 py-2 text-right font-medium" title={`Semana de ${fmtDay(w.start)} a ${fmtDay(w.end)}`}>
                  {fmtDay(w.start)}
                </th>
              ))}
              <th className="px-2 py-2 text-right font-medium">Banco</th>
              <th className="px-2 py-2 text-right font-medium">Diárias</th>
              <th className="px-2 py-2 text-right font-medium">Doações</th>
              <th className="px-2 py-2 text-right font-medium">Semana atual</th>
              <th className="px-2 py-2 text-right font-medium">Mês</th>
              <th className="py-2 pl-3 font-medium">Situação</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const st = statusOf(r);
              return (
                <tr key={r.name} className={r.isNew ? "bg-violet-400/5" : ""}>
                  <td className="py-2 pr-3">
                    <span className={`font-medium ${r.isNew ? "text-violet-300" : ""}`}>{r.name}</span>
                    {r.isNew && (
                      <span
                        className="ml-2 rounded-full border border-violet-400/50 bg-violet-400/15 px-2 py-0.5 text-xs font-medium text-violet-300"
                        title={r.joinedAt ? `Entrou em ${r.joinedAt.slice(8, 10)}/${r.joinedAt.slice(5, 7)}/${r.joinedAt.slice(0, 4)}` : "Entrou há pouco"}
                      >
                        novo{r.joinedAt ? ` · ${r.joinedAt.slice(8, 10)}/${r.joinedAt.slice(5, 7)}` : ""}
                      </span>
                    )}
                    <span className="ml-2 text-xs text-muted">{r.rank}</span>
                  </td>
                  {weeks.map((w) => {
                    const entry = weekDelta(r.name, w.start);
                    return (
                      <td key={w.start} className="px-2 py-2 text-right tabular-nums" title={entry ? `${entry.total} pontos na semana` : "Não estava na guilda"}>
                        {entry ? <span className={tone(entry.delta)}>{signed(entry.delta)}</span> : <span className="text-muted">–</span>}
                      </td>
                    );
                  })}
                  <td className={`px-2 py-2 text-right font-semibold tabular-nums ${tone(r.bank)}`}>{signed(r.bank)}</td>
                  <td className="px-2 py-2 text-right tabular-nums text-muted">{r.points}</td>
                  <td className="px-2 py-2 text-right tabular-nums text-muted">{r.donations}</td>
                  <td className="px-2 py-2 text-right tabular-nums">
                    {r.total}/{GUILD_RULES.goal}
                  </td>
                  <td className="px-2 py-2 text-right tabular-nums">
                    {r.monthTotal}/{GUILD_RULES.monthGoal}
                  </td>
                  <td className="py-2 pl-3">
                    <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${st.className}`}>{st.label}</span>
                  </td>
                </tr>
              );
            })}
          </tbody>
      </DataTable>
      <p className="text-xs text-muted">
        Diárias e Doações = pontos da semana atual. Colunas de datas = saldo de cada semana fechada (total - {GUILD_RULES.goal}); passe o mouse para ver os pontos da semana. “–” = ainda
        não estava na guilda.
      </p>
    </Card>
  );
}
