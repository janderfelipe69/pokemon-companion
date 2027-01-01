/** Testes da ordenação e do CSV do banco, sobre as exportações de data/guild. Uso: npx tsx scripts/check-guild-bank.ts */
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { buildCsv, sortBankRows } from "../src/lib/guild/bankView";
import { computeBoard } from "../src/lib/guild/board";
import { parseGuildExport } from "../src/lib/guild/parse";

let passed = 0;
const check = (name: string, fn: () => void) => { fn(); passed++; console.log(`ok  ${name}`); };

const dir = join(process.cwd(), "data", "guild");
const exports = readdirSync(dir)
  .filter((f) => f.endsWith(".json"))
  .map((f) => parseGuildExport(JSON.parse(readFileSync(join(dir, f), "utf8").replace(/^\uFEFF/, ""))))
  .sort((a, b) => (a.exportedAt < b.exportedAt ? 1 : -1));
const board = computeBoard(exports[0]!, exports[1] ?? null, exports);
const rows = board.rows;
const delta = (name: string, start: string) => board.bank?.byMember.get(name)?.weeks.find((w) => w.start === start)?.delta;

check("ordenar por banco nos dois sentidos", () => {
  const down = sortBankRows(rows, "bank", "desc", delta).map((r) => r.bank);
  assert.deepEqual(down, [...down].sort((a, b) => b - a));
  const up = sortBankRows(rows, "bank", "asc", delta).map((r) => r.bank);
  assert.deepEqual(up, [...up].sort((a, b) => a - b));
});
check("ordenar não perde nem repete ninguém e não altera a lista", () => {
  const before = rows.map((r) => r.name);
  for (const key of ["status", "name", "bank", "week", "month", "points", "donations"] as const)
    assert.deepEqual(sortBankRows(rows, key, "desc", delta).map((r) => r.name).sort(), [...before].sort(), key);
  assert.deepEqual(rows.map((r) => r.name), before);
});
check("quem não estava na semana fica no fim nos dois sentidos", () => {
  const ghost = { ...rows[0]!, name: "fora da semana" };
  for (const direction of ["asc", "desc"] as const)
    assert.equal(sortBankRows([ghost, ...rows], "w:2000-01-03", direction, (n) => (n === ghost.name ? undefined : 1)).at(-1)!.name, ghost.name);
});
check("CSV: separador, aspas, vazio, negativo e proteção contra fórmula", () =>
  assert.equal(buildCsv([["a;b", 'c"d', null, -5, "=1+1"]]), '\uFEFF"a;b";"c""d";;-5;\'=1+1\r\n'));

console.log(`\n${passed} verificações passaram.`);
