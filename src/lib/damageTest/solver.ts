import { round1 } from "./format";
import { HAZARDS, requiredDamage } from "./hazards";

/** Bônus de dano (em %) que a Brute Berry dá ao Pokémon que a usa. Soma com o da runa. */
export const BRUTE_BERRY_PCT = 5;

/**
 * Debuffs de dano (em %) para quando o Pokémon não bate a efetividade máxima da hunt (2x).
 * O dano é proporcional à efetividade (medido no jogo: neutro 1x = 145.427 e 2x = 290.856, exatamente o dobro),
 * então o dano que sobra é efetividade ÷ 2: 1,75x fica com 87,5% (-12,5%), 1,5x com 75% (-25%) e 1x com 50% (-50%).
 * Só o 1x e o 2x foram medidos; 1,75x e 1,5x seguem a mesma proporção.
 */
export const DEBUFF_OPTIONS = [
  { pct: 12.5, label: "-12,5%", hint: "1,75x" },
  { pct: 25, label: "-25%", hint: "1,5x" },
  { pct: 50, label: "-50%", hint: "1x" },
] as const;
export type DebuffPct = 0 | 12.5 | 25 | 50;

/** Pokémon já validado: tem nome e dano maior que zero. `dmg` em k, sem o bônus da runa nem da Brute Berry. */
/** `dmg` em k, sem runa, berry nem debuff. `debuff` em % de dano a menos (0, 12,5, 25 ou 50). */
export type Mon = { id: string | null; name: string; dmg: number; lure: boolean; berry?: boolean; debuff?: number };

/**
 * Ordem de cada rotação, igual à da Pokébar: quem tem lure primeiro, depois o Pokémon normal
 * (lure, normal, lure, normal...). Entre os do mesmo tipo, o de maior dano vem antes.
 * Não altera a lista original.
 */
export function pokebarOrder<T extends { lure: boolean; dmg: number }>(members: readonly T[]): T[] {
  return members.slice().sort((a, b) => Number(b.lure) - Number(a.lure) || b.dmg - a.dmg);
}

/** Deixa só o primeiro lure (na ordem da Pokébar); os outros marcados passam a jogar como normais. */
function demoteExtraLures<T extends { lure: boolean; dmg: number }>(members: readonly T[]): T[] {
  let seen = false;
  return pokebarOrder(members).map((m) => {
    if (!m.lure) return m;
    if (!seen) {
      seen = true;
      return m;
    }
    return { ...m, lure: false };
  });
}

export type Mode = {
  id: "3x3" | "2x2x2";
  label: string;
  /** Pokémon por time. */
  size: number;
  /** Quantidade de times. */
  groups: number;
  unit: "Time" | "Dupla";
};

export const MODES: readonly Mode[] = [
  { id: "3x3", label: "3x3", size: 3, groups: 2, unit: "Time" },
  { id: "2x2x2", label: "2x2x2", size: 2, groups: 3, unit: "Dupla" },
];

export type TeamPlan = { members: Mon[]; total: number };

/** Divisão em que todos os times batem o dano exigido. */
export type Plan = { teams: TeamPlan[]; spread: number; minMargin: number };

/** Melhor tentativa quando nenhuma divisão fecha: o pior time faz `worst`. */
export type Fallback = { teams: TeamPlan[]; worst: number; spread: number };

export type Objective = "equal" | "max-min";

export type SolveOk = { ok: true; required: number; plan: Plan | null; fallback: Fallback | null; lureCount: number; runePct: number; berryCount: number; debuffCount: number; /** Marcou mais lures do que times: todos os marcados podem ser tank. */ flexLure: boolean };
export type SolveError = { ok: false; kind: "count" | "lure"; message: string };
export type SolveResult = SolveOk | SolveError;

const EPS = 1e-9;
const cmp = (x: number, y: number) => (Math.abs(x - y) < EPS ? 0 : x - y);

/** `true` se `a` é uma divisão melhor que `b` para o objetivo escolhido. */
function better(a: Plan, b: Plan, objective: Objective): boolean {
  const keys: [number, number][] =
    objective === "max-min"
      ? [[b.minMargin, a.minMargin], [a.spread, b.spread]] // maior margem do pior time primeiro
      : [[a.spread, b.spread], [b.minMargin, a.minMargin]]; // times o mais parecidos possível
  for (const [x, y] of keys) {
    const c = cmp(x, y);
    if (c) return c < 0;
  }
  return false;
}

/**
 * Divide os Pokémon em times (sem repetir) de forma que todos batam `required`.
 * Regras de lure: se há lures suficientes (um por time), cada time precisa de pelo menos 1;
 * no 3x3 um time pode ter vários, no 2x2x2 cada dupla tem no máximo 1.
 * Exceção (modo flexível): no 2x2x2, marcar mais lures do que duplas significa que todos os marcados podem ser tank.
 * Aí vale qualquer divisão com pelo menos 1 marcado por dupla, mesmo que dois fiquem juntos; em cada dupla
 * só 1 faz o lure e o outro joga como normal.
 */
export function solve(mons: readonly Mon[], opts: { required: number; mode: Mode; objective?: Objective; runePct?: number }): SolveResult {
  const { required, mode, objective = "equal", runePct = 0 } = opts;
  const { size: S, groups: K } = mode;
  const req = round1(required);
  // A runa vale para todos; a Brute Berry só para quem a usa. Os dois bônus somam (ex.: runa 6% + berry 5% = +11%).
  // O debuff (efetividade menor que a máxima) multiplica por cima dos bônus: dano × (1 + bônus) × (1 − debuff).
  const pool = mons.map((m) => ({ ...m, dmg: round1(m.dmg * (1 + (runePct + (m.berry ? BRUTE_BERRY_PCT : 0)) / 100) * (1 - (m.debuff ?? 0) / 100)) }));
  const N = pool.length;

  if (N !== S * K) {
    return { ok: false, kind: "count", message: `O modo ${mode.label} usa todos os pokémons, sem repetir: precisa de exatamente ${S * K} na lista (você tem ${N}).` };
  }

  const lureCount = pool.filter((p) => p.lure).length;
  const minLures = lureCount >= K ? 1 : 0;
  // Nas duplas, mais lures marcados do que duplas = todos os marcados podem ser tank (modo flexível).
  const flexLure = S < 3 && lureCount > K;
  const maxLures = S >= 3 || flexLure ? S : 1;

  const assign: number[] = new Array(N).fill(0);
  const counts: number[] = new Array(K).fill(0);
  let plan: Plan | null = null;
  let fallback: Fallback | null = null;

  const evaluate = () => {
    const groups: Mon[][] = Array.from({ length: K }, () => []);
    pool.forEach((p, i) => groups[assign[i] as number]!.push(p));
    if (lureCount > 0) {
      for (const g of groups) {
        const c = g.filter((p) => p.lure).length;
        if (c < minLures || c > maxLures) return;
      }
    }
    const teams: TeamPlan[] = groups.map((g) => {
      // Modo flexível: só 1 faz o lure por dupla (o de maior dano na ordem da Pokébar); o outro marcado joga como normal.
      const members = flexLure ? demoteExtraLures(g) : g;
      return { members, total: members.reduce((a, m) => a + m.dmg, 0) };
    });
    const totals = teams.map((t) => t.total);
    const min = Math.min(...totals);
    const max = Math.max(...totals);
    if (min >= req - EPS) {
      const cand: Plan = { teams, spread: max - min, minMargin: min - req };
      if (!plan || better(cand, plan, objective)) plan = cand;
      return;
    }
    if (plan) return;
    // Entre divisões com o mesmo pior time, vale a mais equilibrada.
    if (!fallback || cmp(min, fallback.worst) > 0 || (cmp(min, fallback.worst) === 0 && cmp(max - min, fallback.spread) < 0)) {
      fallback = { teams, worst: min, spread: max - min };
    }
  };

  const rec = (i: number) => {
    if (i === N) return evaluate();
    for (let t = 0; t < K; t++) {
      if (counts[t]! < S) {
        counts[t]!++;
        assign[i] = t;
        rec(i + 1);
        counts[t]!--;
      }
    }
  };
  rec(0);

  return { ok: true, required: req, plan, fallback, lureCount, runePct, berryCount: pool.filter((p) => p.berry).length, debuffCount: pool.filter((p) => (p.debuff ?? 0) > 0).length, flexLure };
}

/** Maior hazard que o time fecha em um modo (ou o tipo de erro que impediu a conta). */
export function highestHazard(mons: readonly Mon[], mode: Mode, runePct: number): { kind: "count" | "lure" } | { kind: "ok"; hazard: number | null } {
  let best: number | null = null;
  for (const h of HAZARDS) {
    const r = solve(mons, { required: requiredDamage(h), mode, runePct });
    if (!r.ok) return { kind: r.kind };
    if (r.plan) best = h;
  }
  return { kind: "ok", hazard: best };
}

export type HintTeam = { team: TeamPlan; missing: number; weakest: Mon | null };
/** Quando nada fecha: a melhor divisão possível e quanto falta para o hazard 0. */
export type Hint = { need: number; totalMissing: number; teams: HintTeam[] };

function buildHint(mons: readonly Mon[], mode: Mode, runePct: number): Hint | null {
  const r = solve(mons, { required: 0, mode, objective: "max-min", runePct });
  if (!r.ok || !r.plan) return null;
  const need = requiredDamage(0);
  const teams = r.plan.teams
    .map((team) => {
      const sorted = team.members.slice().sort((a, b) => b.dmg - a.dmg);
      return { team: { ...team, members: sorted }, missing: Math.max(0, need - team.total), weakest: sorted[sorted.length - 1] ?? null };
    })
    .sort((a, b) => a.missing - b.missing || b.team.total - a.team.total);
  return { need, totalMissing: teams.reduce((a, x) => a + x.missing, 0), teams };
}

export type ModeAnalysis = {
  mode: Mode;
  /** Erro específico do modo (ex.: lures demais). */
  error: string | null;
  /** Por hazard: fecha (true), não fecha (false) ou sem conta (null). */
  ok: Record<number, boolean | null>;
  /** Maior hazard que fecha; `null` = nenhum. */
  best: number | null;
  /** Resultado no maior hazard que fecha. */
  result: SolveOk | null;
  hint: Hint | null;
};

export type Analysis = { countError: string | null; modes: ModeAnalysis[] };

/** Roda todos os hazards nos dois modos (3x3 e 2x2x2) para a lista de Pokémon. */
export function analyze(mons: readonly Mon[], runePct: number): Analysis {
  const first = solve(mons, { required: 0, mode: MODES[0]!, runePct });
  if (!first.ok && first.kind === "count") return { countError: first.message, modes: [] };

  const modes = MODES.map<ModeAnalysis>((mode) => {
    const ok: Record<number, boolean | null> = {};
    let error: string | null = null;
    let best: number | null = null;
    let result: SolveOk | null = null;
    for (const h of HAZARDS) {
      const r = solve(mons, { required: requiredDamage(h), mode, runePct });
      if (!r.ok) {
        error = r.message;
        ok[h] = null;
        continue;
      }
      ok[h] = !!r.plan;
      if (r.plan) {
        best = h;
        result = r;
      }
    }
    return { mode, error, ok, best, result, hint: !error && best === null ? buildHint(mons, mode, runePct) : null };
  });
  return { countError: null, modes };
}
