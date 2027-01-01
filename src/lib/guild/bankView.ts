/** Ordenação e exportação da tabela do banco. Só apresentação: os valores vêm de computeBoard/computeBank. */
import type { BoardRow } from "./board";
import { statusOf, type Direction } from "./memberFilters";

export type BankSortKey = "status" | "name" | "bank" | "week" | "month" | "points" | "donations" | `w:${string}`;

const STATUS_ORDER = { risk: 0, covered: 1, going: 2, hit: 3 } as const;
const byName = (a: BoardRow, b: BoardRow) => a.name.localeCompare(b.name, "pt-BR", { sensitivity: "base", numeric: true });

/**
 * "status" crescente é a ordem original do painel: em risco primeiro e, dentro de cada situação, quem tem menos banco + semana.
 * Nas colunas de semana, quem não estava na guilda fica sempre no fim.
 */
export function sortBankRows(rows: BoardRow[], key: BankSortKey, direction: Direction, weekDelta: (name: string, start: string) => number | undefined): BoardRow[] {
  const sign = direction === "asc" ? 1 : -1;
  return [...rows].sort((a, b) => {
    if (key === "name") return sign * byName(a, b);
    if (key === "status") return sign * (STATUS_ORDER[statusOf(a)] - STATUS_ORDER[statusOf(b)] || a.bank + a.total - (b.bank + b.total));
    const value = (r: BoardRow): number | undefined => {
      if (key === "bank") return r.bank;
      if (key === "week") return r.total;
      if (key === "month") return r.monthTotal;
      if (key === "points") return r.points;
      if (key === "donations") return r.donations;
      return weekDelta(r.name, key.slice(2));
    };
    const x = value(a);
    const y = value(b);
    if (x === undefined || y === undefined) return x === y ? byName(a, b) : x === undefined ? 1 : -1;
    return sign * (x - y) || byName(a, b);
  });
}

/** CSV com ";" e BOM, que o Excel em português abre direto. */
export function buildCsv(lines: (string | number | null)[][]): string {
  const cell = (value: string | number | null) => {
    if (value === null) return "";
    if (typeof value === "number") return String(value);
    // Um texto começando por = + - @ viraria fórmula na planilha.
    const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
    return /[;"\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  return `\uFEFF${lines.map((line) => line.map(cell).join(";")).join("\r\n")}\r\n`;
}
