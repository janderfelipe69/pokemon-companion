import type { GuildExport } from "./types";
import { computeBank, donationPointsOf, type BankInfo, type BankSource } from "./bank";
import { joinDateOf } from "./joinDate";
import { daysBetween, nameKey } from "./names";
import { GUILD_RULES } from "./rules";

export { GUILD_RULES };

const RANK_LABELS: Record<string, string> = {
  "the leader": "Líder",
  "a vice-leader": "V-Líder",
  "a member": "Membro",
};
export const RANK_ORDER = ["Líder", "V-Líder", "Membro"] as const;

export type BoardRow = {
  name: string;
  rank: string;
  status: string;
  level: number;
  /** Pontos de diárias (vem pronto no JSON). */
  points: number;
  /** Saldo real doado (só usado para converter em pontos). */
  contribution: number;
  /** Pontos de doação = floor(contribution / 300). */
  donations: number;
  total: number;
  /** Banco do mês: soma de (total - meta) das semanas FECHADAS do mês. Pode ser negativo. */
  bank: number;
  /** Pontos do mês: semanas fechadas + semana em curso. */
  monthTotal: number;
  /** Dia em que entrou na guilda ("AAAA-MM-DD"), se se sabe. */
  joinedAt: string | null;
  /** Entrou há poucos dias (`GUILD_RULES.newMemberDays`): aparece com outra cor. */
  isNew: boolean;
  /** Semana abaixo da meta, mas o banco cobre o que falta (banco + total >= meta). */
  covered: boolean;
  pct: number;
  daysOffline: number | null;
  atRisk: boolean;
  goalHit: boolean;
  maxPoints: boolean;
  levelDelta: number | null;
};

export type BoardSection = { tier: string; members: BoardRow[] };

export type Board = {
  guildName: string;
  /** Nome como veio no JSON (maiúsculas e minúsculas originais). */
  guildLabel: string;
  exportedAt: string;
  rows: BoardRow[];
  sections: BoardSection[];
  topLevel: BoardRow;
  topPoints: BoardRow;
  topDonations: BoardRow;
  /** Maior total de pontos entre os membros (líder e vice-líderes ficam de fora). */
  topTotal: BoardRow;
  totals: { points: number; donations: number; guild: number; avgPct: number; risk: number; bank: number };
  /** Maior banco entre os membros (null quando ninguém tem banco positivo). */
  topBank: BoardRow | null;
  /** Dados do banco do mês (null quando a data da exportação é inválida). */
  bank: BankInfo | null;
  joined: string[];
  departed: string[];
  hasPrevious: boolean;
};

/** Primeiro máximo (empate fica com quem aparece antes, como o max() do Python). */
function maxBy<T>(items: T[], key: (item: T) => number): T {
  let best = items[0];
  for (const item of items) if (key(item) > key(best)) best = item;
  return best;
}

export function donationPoints(contribution: number): number {
  return donationPointsOf(contribution);
}

/** "DD/MM/AAAA HH:MM:SS" -> Date (hora local). */
export function parseLastLogin(text: string): Date | null {
  const m = /^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2}):(\d{2})$/.exec(text);
  if (!m) return null;
  const [, dd, mm, yyyy, hh, mi, ss] = m.map(Number);
  const d = new Date(yyyy, mm - 1, dd, hh, mi, ss);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** "AAAA-MM-DD HH:MM:SS" -> Date (hora local). */
export function parseExportedAt(text: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})$/.exec(text);
  if (!m) return null;
  const [, yyyy, mm, dd, hh, mi, ss] = m.map(Number);
  const d = new Date(yyyy, mm - 1, dd, hh, mi, ss);
  return Number.isNaN(d.getTime()) ? null : d;
}

/**
 * `previous` é a exportação logo anterior (variação de nível e quem entrou/saiu).
 * `history` são todas as exportações conhecidas: delas sai o banco de pontos do mês.
 * `joinedDates` = dia de entrada de cada membro (chave: `nameKey` do nick) guardado no banco. Quem não tem data guardada
 * tem a entrada descoberta pelo histórico: o dia da primeira exportação em que apareceu (se não estava na primeira de todas).
 * Quem entrou há pouco (`GUILD_RULES.newMemberDays`) aparece como novato.
 */
export function computeBoard(current: GuildExport, previous: GuildExport | null = null, history: BankSource[] = [], joinedDates: Record<string, string> = {}): Board {
  const { goal, dailyWeekMax, riskThreshold } = GUILD_RULES;
  // Dias offline são contados a partir do momento da exportação (e não de "agora"),
  // para que uma exportação antiga continue mostrando os mesmos números.
  const reference = parseExportedAt(current.exportedAt) ?? new Date();

  const bankInfo = computeBank(current, history);
  // Histórico em ordem (mais antiga primeiro) até a exportação mostrada, para descobrir quando cada um apareceu.
  const seen: BankSource[] = [
    ...history.filter((e) => e.guild === current.guild && e.exportedAt < current.exportedAt),
    { guild: current.guild, exportedAt: current.exportedAt, members: current.members },
  ].sort((a, b) => (a.exportedAt < b.exportedAt ? -1 : 1));
  const prevByName = new Map((previous?.members ?? []).map((m) => [m.name, m]));
  const currentNames = new Set(current.members.map((m) => m.name));

  const rows: BoardRow[] = current.members.map((m) => {
    const rank = RANK_LABELS[m.rank.toLowerCase()] ?? m.rank;
    const donations = donationPoints(m.contribution);
    const total = m.points + donations;
    const joinedAt = joinedDates[nameKey(m.name)] ?? joinDateOf(m.name, seen);
    const age = joinedAt ? daysBetween(joinedAt, current.exportedAt.slice(0, 10)) : null;
    const isNew = age !== null && age >= 0 && age < GUILD_RULES.newMemberDays;
    const memberBank = bankInfo?.byMember.get(m.name);
    const bank = memberBank?.bank ?? 0;
    const monthTotal = (memberBank?.closedTotal ?? 0) + total;
    // Semana abaixo da meta, mas o banco cobre o que falta: não é problema.
    const covered = total < goal && bank + total >= goal;
    const pct = Math.min(100, Math.round((total / goal) * 100));

    let daysOffline: number | null = null;
    if (m.status !== "online" && m.lastLogin) {
      const last = parseLastLogin(m.lastLogin);
      if (last) daysOffline = Math.max(0, Math.floor((reference.getTime() - last.getTime()) / 86_400_000));
    }

    const prev = prevByName.get(m.name);
    return {
      name: m.name,
      rank,
      status: m.status,
      level: m.level,
      points: m.points,
      contribution: m.contribution,
      donations,
      total,
      joinedAt,
      isNew,
      bank,
      monthTotal,
      covered,
      pct,
      daysOffline,
      atRisk: pct < riskThreshold && bank + total < goal,
      goalHit: pct >= 100,
      maxPoints: m.points >= dailyWeekMax,
      levelDelta: prev ? m.level - prev.level : null,
    };
  });

  // Seções por cargo: Líder, V-Líder, Membro; cargos desconhecidos viram uma seção própria no fim.
  const tiers: string[] = [...RANK_ORDER];
  for (const r of rows) if (!tiers.includes(r.rank)) tiers.push(r.rank);
  const sections: BoardSection[] = tiers
    .map((tier) => ({
      tier,
      members: rows.filter((r) => r.rank === tier).sort((a, b) => a.name.localeCompare(b.name, "pt-BR", { sensitivity: "base", numeric: true })),
    }))
    .filter((s) => s.members.length > 0);

  const memberPool = rows.filter((r) => r.rank !== "Líder" && r.rank !== "V-Líder");
  const pointsSum = rows.reduce((s, r) => s + r.points, 0);
  const donationsSum = rows.reduce((s, r) => s + r.donations, 0);

  const topBankRow = maxBy(rows, (r) => r.bank);

  return {
    guildName: current.guild.toUpperCase(),
    guildLabel: current.guild,
    exportedAt: current.exportedAt,
    rows,
    sections,
    topLevel: maxBy(rows, (r) => r.level),
    topPoints: maxBy(rows, (r) => r.points),
    topDonations: maxBy(rows, (r) => r.donations),
    topTotal: maxBy(memberPool.length ? memberPool : rows, (r) => r.total),
    totals: {
      points: pointsSum,
      donations: donationsSum,
      guild: pointsSum + donationsSum,
      avgPct: Math.round(rows.reduce((s, r) => s + r.pct, 0) / rows.length),
      risk: rows.filter((r) => r.atRisk).length,
      bank: rows.reduce((sum, r) => sum + r.bank, 0),
    },
    topBank: topBankRow.bank > 0 ? topBankRow : null,
    bank: bankInfo,
    joined: previous ? current.members.filter((m) => !prevByName.has(m.name)).map((m) => m.name) : [],
    departed: previous ? (previous.members.map((m) => m.name).filter((n) => !currentNames.has(n))) : [],
    hasPrevious: previous !== null,
  };
}
