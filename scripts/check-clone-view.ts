/** Testes do filtro e da ordenação dos times de clones. Uso: npx tsx scripts/check-clone-view.ts */
import assert from "node:assert/strict";
import type { CloneTeam } from "../src/config/guildClones";
import { emptyCloneFilters, filterTeams, sortTeams, vacancies } from "../src/lib/guild/cloneView";

const team = (id: number, difficulty: CloneTeam["difficulty"], members: string[], full = false): CloneTeam => ({ id, difficulty, leader: members[0]!, note: null, createdAt: `2026-12-0${id}T10:00:00Z`, members, full });
const teams = [team(1, "easy", ["Ana"]), team(2, "hard", ["S K O L", "Bia", "Caio"]), team(3, "medium", ["Duda", "Enzo", "Fe", "Gi"], true)];
const ids = (list: CloneTeam[]) => list.map((t) => t.id);
let passed = 0;
const check = (name: string, fn: () => void) => { fn(); passed++; console.log(`ok  ${name}`); };

check("vagas: time completo não tem", () => assert.deepEqual(teams.map(vacancies), [3, 1, 0]));
check("busca por líder ou integrante, ignorando espaços", () => {
  assert.deepEqual(ids(filterTeams(teams, { ...emptyCloneFilters, query: "skol" })), [2]);
  assert.deepEqual(ids(filterTeams(teams, { ...emptyCloneFilters, query: "enz" })), [3]);
});
check("filtros combinados e resultado vazio", () => {
  assert.deepEqual(ids(filterTeams(teams, { ...emptyCloneFilters, difficulty: "hard", availability: "open" })), [2]);
  assert.deepEqual(filterTeams(teams, { ...emptyCloneFilters, difficulty: "easy", availability: "full" }), []);
});
check("ordenações", () => {
  assert.deepEqual(ids(sortTeams(teams, "closing")), [2, 1, 3]);
  assert.deepEqual(ids(sortTeams(teams, "vacancies")), [1, 2, 3]);
  assert.deepEqual(ids(sortTeams(teams, "difficulty")), [1, 3, 2]);
  assert.deepEqual(ids(sortTeams(teams, "recent")), [3, 2, 1]);
});
console.log(`\n${passed} verificações passaram.`);
