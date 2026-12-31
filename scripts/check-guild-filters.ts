/** Testes dos filtros da guilda, sobre as exportações reais de data/guild. Uso: npx tsx scripts/check-guild-filters.ts */
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { computeBoard } from "../src/lib/guild/board";
import { emptyMemberFilters, filterMembers, offlineDays, sortMembers, statusOf, SORT_KEYS, type MemberFilters } from "../src/lib/guild/memberFilters";
import { parseGuildExport } from "../src/lib/guild/parse";

let passed = 0;
const check = (name: string, fn: () => void) => { fn(); passed++; console.log(`ok  ${name}`); };

const dir = join(process.cwd(), "data", "guild");
const exports = readdirSync(dir)
  .filter((f) => f.endsWith(".json"))
  .map((f) => parseGuildExport(JSON.parse(readFileSync(join(dir, f), "utf8").replace(/^\uFEFF/, ""))))
  .sort((a, b) => (a.exportedAt < b.exportedAt ? 1 : -1));
assert.ok(exports.length > 0, "coloque ao menos uma exportação em data/guild");

const board = computeBoard(exports[0]!, exports[1] ?? null, exports);
const rows = board.rows;
const ranks = board.sections.map((s) => s.tier);
const names = (list: typeof rows) => list.map((r) => r.name).sort();
const run = (patch: Partial<MemberFilters>) => filterMembers(rows, { ...emptyMemberFilters(), ...patch });
const range = (key: keyof MemberFilters["ranges"], min = "", max = "") => ({ ranges: { ...emptyMemberFilters().ranges, [key]: { min, max } } });
const middle = [...rows.map((r) => r.total)].sort((a, b) => a - b)[Math.floor(rows.length / 2)]!;

check("sem filtros devolve todos", () => assert.equal(run({}).length, rows.length));
check("busca ignora maiúsculas e espaços", () => {
  const first = rows[0]!;
  assert.ok(run({ query: ` ${first.name.toUpperCase().replace(/\s/g, "")} ` }).includes(first));
});
check("situações somadas cobrem a guilda inteira, sem repetir", () => {
  const each = (["hit", "covered", "going", "risk"] as const).map((s) => run({ statuses: [s] }).length);
  assert.equal(each.reduce((a, b) => a + b, 0), rows.length);
  assert.equal(run({ statuses: ["hit", "covered", "going", "risk"] }).length, rows.length);
});
check("situação + cargo + pontos se combinam (E)", () => {
  const found = run({ statuses: ["going", "risk"], ranks: [ranks.at(-1)!], ...range("points", String(middle)) });
  assert.deepEqual(names(found), names(rows.filter((r) => ["going", "risk"].includes(statusOf(r)) && r.rank === ranks.at(-1) && r.total >= middle)));
});
check("cada faixa usa o campo certo", () => {
  assert.ok(run(range("bank", "", "-1")).every((r) => r.bank < 0));
  assert.ok(run(range("level", "400", "460")).every((r) => r.level >= 400 && r.level <= 460));
  assert.ok(run(range("month", String(middle))).every((r) => r.monthTotal >= middle));
  assert.ok(run(range("offline", "1")).every((r) => (offlineDays(r) ?? 0) >= 1));
  assert.equal(run(range("points", "0")).length, rows.length);
});
check("novatos", () => assert.deepEqual(names(run({ newOnly: true })), names(rows.filter((r) => r.isNew))));
check("texto inválido na faixa é ignorado", () => assert.equal(run(range("bank", "-", "abc")).length, rows.length));
check("resultado vazio: mínimo maior que máximo, nome inexistente", () => {
  assert.equal(run(range("points", "10", "5")).length, 0);
  assert.equal(run({ query: "zzzzzz" }).length, 0);
});
check("todas as ordenações mantêm os mesmos membros, nos dois sentidos", () => {
  for (const key of SORT_KEYS) for (const direction of ["asc", "desc"] as const) assert.deepEqual(names(sortMembers(rows, key, direction, ranks)), names(rows), `${key} ${direction}`);
});
check("ordem crescente e decrescente", () => {
  for (const [key, value] of [["points", "total"], ["bank", "bank"], ["level", "level"], ["month", "monthTotal"]] as const) {
    const up = sortMembers(rows, key, "asc", ranks).map((r) => r[value]);
    assert.deepEqual(up, [...up].sort((a, b) => a - b), key);
    const down = sortMembers(rows, key, "desc", ranks).map((r) => r[value]);
    assert.deepEqual(down, [...down].sort((a, b) => b - a), key);
  }
});
check("cargo segue a ordem da guilda", () => assert.equal(sortMembers(rows, "rank", "asc", ranks)[0]!.rank, ranks[0]));
check("atividade: sem dado fica no fim nos dois sentidos", () => {
  const unknown = { ...rows[0]!, name: "sem dado", status: "offline", daysOffline: null };
  for (const direction of ["asc", "desc"] as const) assert.equal(sortMembers([unknown, ...rows], "activity", direction, ranks).at(-1)!.name, "sem dado");
});
check("atividade: online antes de offline com 0 dias", () => {
  const offline = { ...rows[0]!, name: "aaa saiu hoje", status: "offline", daysOffline: 0 };
  const online = { ...rows[0]!, name: "zzz online", status: "online", daysOffline: null };
  assert.deepEqual(sortMembers([offline, online], "activity", "asc", ranks), [online, offline]);
  assert.deepEqual(sortMembers([online, offline], "activity", "desc", ranks), [offline, online]);
});
check("ordenar não altera a lista original", () => {
  const before = rows.map((r) => r.name);
  sortMembers(rows, "name", "desc", ranks);
  assert.deepEqual(rows.map((r) => r.name), before);
});

console.log(`\n${passed} verificações passaram.`);
