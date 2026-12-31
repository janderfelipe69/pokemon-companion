import { GUILD_RULES } from "./rules";

/**
 * Banco de pontos: o que passa de 60 numa semana vai pro banco e cobre semanas abaixo da meta.
 * O banco zera todo mês.
 *
 * Tudo é calculado a partir das exportações da pasta data/guild (uma por dia): não existe tabela nova,
 * e o histórico é o próprio conjunto de arquivos.
 *
 * Regras de calendário (as datas do JSON são horário de Brasília, sem fuso):
 *  - a semana vai de segunda a domingo (o boss fecha a semana no domingo às 21:30);
 *  - uma semana inteira pertence a um mês só: o mês onde cai a maior parte dos dias, ou seja, o mês da quinta-feira.
 *    Ex.: 30/11 a 06/12 é de dezembro; 28/12 a 03/01 também é de dezembro (o banco só zera na semana que começa em 04/01);
 *  - quem não aparece numa semana com exportação saiu da guilda: o banco dele zera (se voltar, começa do zero);
 *  - pontos e doações só crescem dentro da semana, então o total final de cada membro é o MAIOR valor visto
 *    nas exportações daquela semana. Isso evita perder pontos se alguém exportar logo depois do reset.
 */

/** O mínimo que o cálculo do banco precisa de uma exportação (um GuildExport completo também serve). */
export type BankSource = {
  guild: string;
  /** "AAAA-MM-DD HH:MM:SS" */
  exportedAt: string;
  members: { name: string; points: number; contribution: number }[];
};

const DAY_MS = 86_400_000;
const MONTH_NAMES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

/** Dia como número inteiro (dias desde 1970), para somar e subtrair dias sem se preocupar com fuso. */
type DayNumber = number;

function dayOf(exportedAt: string): DayNumber | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})$/.exec(exportedAt);
  if (!m) return null;
  const [, y, mo, d] = m.map(Number);
  const ms = Date.UTC(y, mo - 1, d);
  return Number.isNaN(ms) ? null : Math.floor(ms / DAY_MS);
}

/** Segunda-feira da semana de `day`. */
function mondayOf(day: DayNumber): DayNumber {
  const weekday = new Date(day * DAY_MS).getUTCDay(); // 0 = domingo
  return day - ((weekday + 6) % 7);
}

function isoDate(day: DayNumber): string {
  return new Date(day * DAY_MS).toISOString().slice(0, 10);
}

/** "2026-12": mês da semana que começa em `monday` = o mês da quinta-feira dela (onde cai a maior parte dos dias). */
function monthOfWeek(monday: DayNumber): string {
  return isoDate(monday + 3).slice(0, 7);
}

function monthLabel(month: string): string {
  const [y, m] = month.split("-").map(Number);
  return `${MONTH_NAMES[m - 1]} de ${y}`;
}

export function donationPointsOf(contribution: number): number {
  return Math.floor(contribution / GUILD_RULES.balancePerPoint);
}

export type BankWeek = {
  /** Segunda-feira da semana, "AAAA-MM-DD". */
  start: string;
  /** Domingo da semana, "AAAA-MM-DD". */
  end: string;
  /** Última exportação que entrou na conta desta semana. */
  lastExportedAt: string;
  /** A última exportação foi antes do domingo: pontos do fim da semana podem ter ficado de fora. */
  incomplete: boolean;
};

export type MemberWeek = {
  start: string;
  total: number;
  /** total - meta: positivo vai pro banco, negativo sai dele. */
  delta: number;
};

export type MemberBank = {
  /** Soma dos saldos das semanas fechadas do mês (pode ser negativa). */
  bank: number;
  /** Soma dos totais das semanas fechadas do mês. */
  closedTotal: number;
  /** Semanas fechadas em que o membro apareceu, da mais antiga para a mais nova. */
  weeks: MemberWeek[];
};

export type BankInfo = {
  /** "2026-12" */
  month: string;
  /** "dezembro de 2026" */
  monthLabel: string;
  /** Segunda e domingo da semana em curso. */
  currentWeek: { start: string; end: string };
  /** Semanas já fechadas neste mês (a em curso não entra). */
  closedWeeks: BankWeek[];
  /** Semanas fechadas do mês sem nenhuma exportação (ninguém foi cobrado nem ganhou nada nelas). */
  missingWeeks: string[];
  byMember: Map<string, MemberBank>;
};

export type Peak = { points: number; contribution: number };

/**
 * Calcula o banco de cada membro como estava na exportação `current`.
 * `history` pode trazer qualquer exportação (inclusive a própria `current` e as mais novas: são ignoradas).
 */
export function computeBank(current: BankSource, history: BankSource[]): BankInfo | null {
  const currentDay = dayOf(current.exportedAt);
  if (currentDay === null) return null;

  const currentMonday = mondayOf(currentDay);
  const month = monthOfWeek(currentMonday);

  // Exportações até a atual (mesma guilda), mais a própria atual (pode ser um arquivo enviado e não salvo).
  const usable = history.filter((e) => e.guild === current.guild && e.exportedAt < current.exportedAt && e.exportedAt !== current.exportedAt);
  usable.push(current);

  // Agrupa por semana as que são do mês e anteriores à semana em curso (as fechadas).
  const weeks = new Map<DayNumber, { peaks: Map<string, Peak>; last: string }>();
  for (const e of usable) {
    const day = dayOf(e.exportedAt);
    if (day === null) continue;
    const monday = mondayOf(day);
    if (monday >= currentMonday) continue; // semana em curso: não fecha ainda
    if (monthOfWeek(monday) !== month) continue; // de outro mês: o banco zerou
    let week = weeks.get(monday);
    if (!week) {
      week = { peaks: new Map(), last: e.exportedAt };
      weeks.set(monday, week);
    }
    if (e.exportedAt > week.last) week.last = e.exportedAt;
    for (const m of e.members) {
      const peak = week.peaks.get(m.name) ?? { points: 0, contribution: 0 };
      peak.points = Math.max(peak.points, m.points);
      peak.contribution = Math.max(peak.contribution, m.contribution);
      week.peaks.set(m.name, peak);
    }
  }

  const ordered = [...weeks.entries()].sort((a, b) => a[0] - b[0]);
  const closedWeeks: BankWeek[] = ordered.map(([monday, w]) => {
    const lastDay = dayOf(w.last) ?? monday;
    return { start: isoDate(monday), end: isoDate(monday + 6), lastExportedAt: w.last, incomplete: lastDay < monday + 6 };
  });

  // Semanas do mês (de quando ele começou até a semana anterior à atual) sem nenhuma exportação.
  const missingWeeks: string[] = [];
  const monthStartWeek = firstWeekOfMonth(month);
  for (let monday = monthStartWeek; monday < currentMonday; monday += 7) {
    if (!weeks.has(monday)) missingWeeks.push(isoDate(monday));
  }

  const byMember = new Map<string, MemberBank>();
  for (const [monday, w] of ordered) {
    // Quem não aparece numa semana (que tem exportação) saiu da guilda: o banco dele zera.
    // Se voltar depois, começa do zero.
    for (const name of [...byMember.keys()]) if (!w.peaks.has(name)) byMember.delete(name);
    for (const [name, peak] of w.peaks) {
      const total = peak.points + donationPointsOf(peak.contribution);
      const entry = byMember.get(name) ?? { bank: 0, closedTotal: 0, weeks: [] };
      const delta = total - GUILD_RULES.goal;
      entry.bank += delta;
      entry.closedTotal += total;
      entry.weeks.push({ start: isoDate(monday), total, delta });
      byMember.set(name, entry);
    }
  }

  return {
    month,
    monthLabel: monthLabel(month),
    currentWeek: { start: isoDate(currentMonday), end: isoDate(currentMonday + 6) },
    closedWeeks,
    missingWeeks,
    byMember,
  };
}

/** Segunda-feira da primeira semana do mês "AAAA-MM" (a que tem a primeira quinta-feira do mês). */
function firstWeekOfMonth(month: string): DayNumber {
  const [y, m] = month.split("-").map(Number);
  const first = Math.floor(Date.UTC(y, m - 1, 1) / DAY_MS);
  const weekday = new Date(first * DAY_MS).getUTCDay(); // 0 = domingo ... 4 = quinta
  const firstThursday = first + ((4 - weekday + 7) % 7);
  return firstThursday - 3;
}

export type WeekGroup = {
  /** Segunda-feira, "AAAA-MM-DD". */
  start: string;
  /** Domingo, "AAAA-MM-DD". */
  end: string;
  /** Mês da semana (o da quinta-feira), "AAAA-MM". */
  month: string;
  /** Última exportação que caiu nesta semana. */
  last: string;
  /** Maior valor de pontos e doações de cada membro na semana. */
  peaks: Map<string, Peak>;
};

/** Todas as semanas que têm exportação, da mais antiga para a mais nova (mesma regra de calendário do banco). */
export function groupWeeks(exports: BankSource[]): WeekGroup[] {
  const byMonday = new Map<DayNumber, WeekGroup>();
  for (const e of exports) {
    const day = dayOf(e.exportedAt);
    if (day === null) continue;
    const monday = mondayOf(day);
    let week = byMonday.get(monday);
    if (!week) {
      week = { start: isoDate(monday), end: isoDate(monday + 6), month: monthOfWeek(monday), last: e.exportedAt, peaks: new Map() };
      byMonday.set(monday, week);
    }
    if (e.exportedAt > week.last) week.last = e.exportedAt;
    for (const m of e.members) {
      const peak = week.peaks.get(m.name) ?? { points: 0, contribution: 0 };
      peak.points = Math.max(peak.points, m.points);
      peak.contribution = Math.max(peak.contribution, m.contribution);
      week.peaks.set(m.name, peak);
    }
  }
  return [...byMonday.entries()].sort((a, b) => a[0] - b[0]).map(([, w]) => w);
}

export { monthLabel };
