/** Filtro e ordenação da lista de times de clones. Só apresentação: as regras de entrar e sair ficam no servidor. */
import { CLONE_DIFFICULTIES, CLONE_TEAM_SIZE, type CloneDifficultyKey, type CloneTeam } from "../../config/guildClones";

export type CloneFilters = { query: string; difficulty: CloneDifficultyKey | "all"; availability: "all" | "open" | "full" };
export type CloneSort = "closing" | "vacancies" | "difficulty" | "recent";

export const emptyCloneFilters: CloneFilters = { query: "", difficulty: "all", availability: "all" };

export const vacancies = (team: CloneTeam) => (team.full ? 0 : Math.max(0, CLONE_TEAM_SIZE - team.members.length));

const key = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f\s]/g, "").toLowerCase();
const level = (team: CloneTeam) => CLONE_DIFFICULTIES.findIndex((d) => d.key === team.difficulty);

/** A busca vale para líder e integrantes. */
export function filterTeams(teams: readonly CloneTeam[], f: CloneFilters): CloneTeam[] {
  const q = key(f.query);
  return teams.filter(
    (t) =>
      (f.difficulty === "all" || t.difficulty === f.difficulty) &&
      (f.availability === "all" || (f.availability === "full" ? t.full : !t.full)) &&
      (!q || [t.leader, ...t.members].some((name) => key(name).includes(q))),
  );
}

export function sortTeams(teams: readonly CloneTeam[], sort: CloneSort): CloneTeam[] {
  const newest = (a: CloneTeam, b: CloneTeam) => Date.parse(b.createdAt) - Date.parse(a.createdAt) || b.id - a.id;
  return [...teams].sort((a, b) => {
    // Times fechados vão para o fim quando a ordem é sobre vagas.
    if (sort === "closing") return Number(a.full) - Number(b.full) || vacancies(a) - vacancies(b) || newest(a, b);
    if (sort === "vacancies") return vacancies(b) - vacancies(a) || newest(a, b);
    if (sort === "difficulty") return level(a) - level(b) || newest(a, b);
    return newest(a, b);
  });
}
