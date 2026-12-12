import { donationPointsOf, groupWeeks, monthLabel, type BankSource } from "./bank";
import { GUILD_RULES } from "./rules";

/**
 * Histórico de um membro: semana a semana, mês a mês, com o banco acumulado.
 * Usa as mesmas regras do banco do quadro (segunda a domingo; o mês é o do domingo; o banco zera todo mês;
 * quem não aparece numa semana saiu da guilda e perde o banco).
 */

export type HistoryWeek = {
  /** Segunda e domingo da semana, "AAAA-MM-DD". */
  start: string;
  end: string;
  points: number;
  donations: number;
  total: number;
  /** total - meta (positivo vai pro banco, negativo sai dele). */
  delta: number;
  /** Banco depois desta semana. Null na semana em andamento (ela ainda não entra no banco). */
  bankAfter: number | null;
  /** É a semana da última exportação (ainda não fechou). */
  open: boolean;
};

export type HistoryMonth = {
  /** "AAAA-MM" */
  month: string;
  label: string;
  weeks: HistoryWeek[];
  /** Banco ao fim das semanas fechadas do mês. */
  bank: number;
  /** Semanas fechadas + a semana em andamento. */
  monthTotal: number;
  closedWeeks: number;
  /** Quantas das semanas fechadas bateram a meta. */
  weeksHit: number;
  /** O mês chegou à meta mensal. */
  hit: boolean;
  /** O mês da última exportação. */
  current: boolean;
};

/** Do mês mais recente para o mais antigo; dentro de cada mês, as semanas em ordem cronológica. */
export function computeMemberHistory(name: string, history: BankSource[]): HistoryMonth[] {
  if (history.length === 0) return [];
  const latest = history.reduce((a, b) => (b.exportedAt > a.exportedAt ? b : a));
  const weeks = groupWeeks(history.filter((e) => e.guild === latest.guild));
  const openStart = weeks[weeks.length - 1]?.start;

  const months = new Map<string, HistoryMonth>();
  let running = 0;
  let lastMonth = "";
  let away = false;
  for (const week of weeks) {
    if (week.month !== lastMonth) {
      running = 0; // o banco zera todo mês
      lastMonth = week.month;
    }
    const peak = week.peaks.get(name);
    if (!peak) {
      running = 0; // não aparece nesta semana: não estava na guilda (ou saiu), então o banco zera
      away = true;
      continue;
    }
    if (away) {
      // Voltou: no mês em que ele saiu e voltou, o que valia antes da saída fica de fora (igual ao banco do quadro).
      months.delete(week.month);
      away = false;
    }

    const donations = donationPointsOf(peak.contribution);
    const total = peak.points + donations;
    const open = week.start === openStart;
    if (!open) running += total - GUILD_RULES.goal;

    let month = months.get(week.month);
    if (!month) {
      month = { month: week.month, label: monthLabel(week.month), weeks: [], bank: 0, monthTotal: 0, closedWeeks: 0, weeksHit: 0, hit: false, current: false };
      months.set(week.month, month);
    }
    month.weeks.push({ start: week.start, end: week.end, points: peak.points, donations, total, delta: total - GUILD_RULES.goal, bankAfter: open ? null : running, open });
    month.monthTotal += total;
    month.bank = running;
    if (open) month.current = true;
    else {
      month.closedWeeks += 1;
      if (total >= GUILD_RULES.goal) month.weeksHit += 1;
    }
  }

  const result = [...months.values()].sort((a, b) => (a.month < b.month ? 1 : -1));
  for (const m of result) m.hit = m.monthTotal >= GUILD_RULES.monthGoal;
  return result;
}
