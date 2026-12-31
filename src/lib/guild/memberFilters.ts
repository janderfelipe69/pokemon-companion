/**
 * Filtros e ordenação da lista de membros. Funções puras sobre BoardRow: não calculam pontuação nem banco,
 * só escolhem e ordenam o que computeBoard já devolveu.
 *
 * Combinação: filtros diferentes se somam (E). Dentro de situação e de cargo, marcar várias opções amplia (OU).
 */
import type { MemberStatus } from "../../config/guildStatus";
import type { BoardRow } from "./board";

/** A mesma classificação usada no painel: a ordem das condições importa. */
export const statusOf = (r: BoardRow): MemberStatus => (r.goalHit ? "hit" : r.covered ? "covered" : r.atRisk ? "risk" : "going");

export const RANGE_KEYS = ["points", "bank", "level", "offline", "month"] as const;
export type RangeKey = (typeof RANGE_KEYS)[number];

/** Guardados como texto, para dar para digitar "-" antes do número. Vazio = sem limite. */
export type Range = { min: string; max: string };

export type MemberFilters = {
  query: string;
  ranks: string[];
  statuses: MemberStatus[];
  newOnly: boolean;
  ranges: Record<RangeKey, Range>;
};

export const SORT_KEYS = ["rank", "name", "points", "month", "bank", "level", "activity"] as const;
export type SortKey = (typeof SORT_KEYS)[number];
export type Direction = "asc" | "desc";

/** O sentido que faz mais sentido ao escolher cada ordenação. */
export const DEFAULT_DIRECTION: Record<SortKey, Direction> = { rank: "asc", name: "asc", points: "desc", month: "desc", bank: "desc", level: "desc", activity: "asc" };

export const emptyMemberFilters = (): MemberFilters => ({
  query: "",
  ranks: [],
  statuses: [],
  newOnly: false,
  ranges: { points: { min: "", max: "" }, bank: { min: "", max: "" }, level: { min: "", max: "" }, offline: { min: "", max: "" }, month: { min: "", max: "" } },
});

/**
 * Dias sem entrar, contados até o momento da exportação. Online = 0.
 * null = a exportação não informa (offline sem último login válido).
 */
export const offlineDays = (r: BoardRow): number | null => (r.status === "online" ? 0 : r.daysOffline);

const RANGE_VALUE: Record<RangeKey, (r: BoardRow) => number | null> = {
  points: (r) => r.total,
  bank: (r) => r.bank,
  level: (r) => r.level,
  offline: offlineDays,
  month: (r) => r.monthTotal,
};

export function parseLimit(text: string): number | null {
  const value = text.trim().replace(",", ".");
  if (value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

/** Ignora maiúsculas, acentos e espaços ("skol" acha "S K O L"). */
export const searchKey = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f\s]/g, "").toLowerCase();

export function matchesMember(r: BoardRow, f: MemberFilters): boolean {
  if (!searchKey(r.name).includes(searchKey(f.query))) return false;
  if (f.ranks.length > 0 && !f.ranks.includes(r.rank)) return false;
  if (f.statuses.length > 0 && !f.statuses.includes(statusOf(r))) return false;
  if (f.newOnly && !r.isNew) return false;
  return RANGE_KEYS.every((key) => {
    const min = parseLimit(f.ranges[key].min);
    const max = parseLimit(f.ranges[key].max);
    if (min === null && max === null) return true;
    const value = RANGE_VALUE[key](r);
    return value !== null && (min === null || value >= min) && (max === null || value <= max);
  });
}

export const filterMembers = (rows: BoardRow[], filters: MemberFilters) => rows.filter((r) => matchesMember(r, filters));

const byName = (a: BoardRow, b: BoardRow) => a.name.localeCompare(b.name, "pt-BR", { sensitivity: "base", numeric: true });

/**
 * Devolve uma nova lista ordenada. `rankOrder` é a ordem dos cargos (Líder, V-Líder, Membro...).
 * Empates vão por nome, e quem não tem o dado de atividade fica sempre no fim.
 */
export function sortMembers(rows: BoardRow[], key: SortKey, direction: Direction, rankOrder: string[]): BoardRow[] {
  const sign = direction === "asc" ? 1 : -1;
  const value: Record<Exclude<SortKey, "name">, (r: BoardRow) => number | null> = {
    rank: (r) => rankOrder.indexOf(r.rank),
    points: (r) => r.total,
    month: (r) => r.monthTotal,
    bank: (r) => r.bank,
    level: (r) => r.level,
    // Online vem antes de quem saiu há menos de um dia (os dois têm 0 dias offline).
    activity: (r) => (r.status === "online" ? -1 : r.daysOffline),
  };
  return [...rows].sort((a, b) => {
    if (key === "name") return sign * byName(a, b);
    const x = value[key](a);
    const y = value[key](b);
    if (x === null || y === null) return x === y ? byName(a, b) : x === null ? 1 : -1;
    return sign * (x - y) || byName(a, b);
  });
}
