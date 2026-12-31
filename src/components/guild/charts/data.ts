/** Organiza para os gráficos os dados que já existem (Board + exportações). Não altera nenhuma regra. */
import { donationPointsOf, groupWeeks, type BankSource } from "@/lib/guild/bank";
import { GUILD_RULES, type Board } from "@/lib/guild/board";

export type Week = {
  /** Segunda-feira, "AAAA-MM-DD". */
  start: string;
  /** "AAAA-MM" (o da quinta-feira), como no banco. */
  month: string;
  points: number;
  donations: number;
  total: number;
  /** Total de cada membro que aparecia naquela semana. */
  byMember: Map<string, number>;
  current: boolean;
  /** Semana fechada cuja última exportação foi antes do domingo. */
  incomplete: boolean;
  /** Semana entre duas exportações sem nenhum dado. */
  missing: boolean;
};

const addDays = (iso: string, days: number) => new Date(Date.parse(`${iso}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);

/**
 * Uma entrada por semana até a exportação mostrada. A semana em curso vem da própria exportação (igual aos indicadores);
 * as anteriores, do maior valor de cada membro nas exportações daquela semana (mesma regra do banco).
 */
export function weeklySeries(board: Board, history: BankSource[]): Week[] {
  if (!board.bank) return [];
  const currentStart = board.bank.currentWeek.start;
  const past = history.filter((e) => e.guild === board.guildLabel && e.exportedAt < board.exportedAt);

  const weeks: Week[] = groupWeeks(past)
    .filter((w) => w.start < currentStart)
    .map((w) => {
      let points = 0;
      let donations = 0;
      const byMember = new Map<string, number>();
      for (const [name, peak] of w.peaks) {
        const donated = donationPointsOf(peak.contribution);
        points += peak.points;
        donations += donated;
        byMember.set(name, peak.points + donated);
      }
      return { start: w.start, month: w.month, points, donations, total: points + donations, byMember, current: false, incomplete: w.last.slice(0, 10) < w.end, missing: false };
    });

  weeks.push({
    start: currentStart,
    month: board.bank.month,
    points: board.totals.points,
    donations: board.totals.donations,
    total: board.totals.guild,
    byMember: new Map(board.rows.map((r) => [r.name, r.total])),
    current: true,
    incomplete: false,
    missing: false,
  });

  // Semanas sem exportação aparecem como buraco, para a comparação não parecer contínua.
  const filled: Week[] = [];
  for (const week of weeks) {
    let next = filled.length ? addDays(filled[filled.length - 1]!.start, 7) : week.start;
    while (next < week.start) {
      filled.push({ start: next, month: addDays(next, 3).slice(0, 7), points: 0, donations: 0, total: 0, byMember: new Map(), current: false, incomplete: false, missing: true });
      next = addDays(next, 7);
    }
    filled.push(week);
  }
  return filled;
}

/** Meta da guilda numa semana: a meta individual vezes quantos membros havia nela. */
export const guildGoal = (week: Week) => week.byMember.size * GUILD_RULES.goal;

/** Um "teto redondo" e as marcas do eixo. */
export function axis(max: number): { top: number; ticks: number[] } {
  const rough = Math.max(1, max) / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => s >= rough)!;
  const top = Math.ceil(Math.max(1, max) / step) * step;
  return { top, ticks: Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step) };
}
