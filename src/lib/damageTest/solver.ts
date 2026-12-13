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

/** Divisão em que todos os times batem o dano exigido. `bench` = quem sobrou da lista e ficou de fora. */
export type Plan = { teams: TeamPlan[]; spread: number; minMargin: number; bench: Mon[] };

/** Melhor tentativa quando nenhuma divisão fecha: o pior time faz `worst`. */
export type Fallback = { teams: TeamPlan[]; worst: number; spread: number; bench: Mon[] };

export type Objective = "equal" | "max-min";

export type SolveOk = {
  ok: true;
  required: number;
  plan: Plan | null;
  fallback: Fallback | null;
  /** Lures marcados na lista toda. */
  lureCount: number;
  runePct: number;
  /** Berry e debuff dos Pokémon que entraram no time (se nada fecha, da lista toda). */
  berryCount: number;
  debuffCount: number;
  /** Marcou mais lures do que times: todos os marcados podem ser tank. */
  flexLure: boolean;
  /** Quantos Pokémon havia na lista (o app escolhe os melhores para o time). */
  poolSize: number;
};
export type SolveError = { ok: false; kind: "count" | "lure"; message: string };
export type SolveResult = SolveOk | SolveError;

const EPS = 1e-9;
const cmp = (x: number, y: number) => (Math.abs(x - y) < EPS ? 0 : x - y);

/** Mínimo de Pokémon na lista para montar o time. */
export const minMonsMessage = (mode: Mode, n: number) =>
  `O modo ${mode.label} usa ${mode.size * mode.groups} pokémons: coloque pelo menos ${mode.size * mode.groups} na lista, com o dano preenchido (você tem ${n}).`;

/** `sorted`: o total de cada time, do menor para o maior. */
type Candidate = { groups: number[][]; min: number; max: number; sorted: number[] };
type LureRules = { any: boolean; min: number; max: number; flex: boolean };

/**
 * Regras de lure, olhando a lista toda: se há lures suficientes (um por time), cada time precisa de pelo menos 1;
 * no 3x3 um time pode ter vários, no 2x2x2 cada dupla tem no máximo 1.
 * Exceção (modo flexível): no 2x2x2, marcar mais lures do que duplas significa que todos os marcados podem ser tank.
 * Aí vale qualquer divisão com pelo menos 1 marcado por dupla, mesmo que dois fiquem juntos; em cada dupla
 * só 1 faz o lure e o outro joga como normal.
 */
function lureRules(lureCount: number, mode: Mode): LureRules {
  const { size: S, groups: K } = mode;
  const flex = S < 3 && lureCount > K;
  return { any: lureCount > 0, min: lureCount >= K ? 1 : 0, max: S >= 3 || flex ? S : 1, flex };
}

/**
 * Procura a melhor forma de escolher `size × groups` Pokémon da lista e dividi-los em times.
 *  - `req` = dano que cada time precisa fazer (null = sem exigência: devolve a divisão cujo pior time faz mais).
 *  - `objective` "equal": times o mais parecidos possível; "max-min": o pior time o mais forte possível e, em caso de
 *    empate, o segundo pior time o mais forte possível, e assim por diante (nunca deixa de fora um Pokémon mais forte
 *    só para equilibrar os times).
 * Cada divisão é vista uma vez só (a ordem dos times não importa) e a busca corta os ramos que não podem ganhar.
 */
function search(dmg: readonly number[], lure: readonly boolean[], mode: Mode, rules: LureRules, req: number | null, objective: Objective): Candidate | null {
  const { size: S, groups: K } = mode;
  const N = dmg.length;
  const used: boolean[] = new Array(N).fill(false);
  const groups: number[][] = Array.from({ length: K }, () => []);
  const totals: number[] = new Array(K).fill(0);
  let best: Candidate | null = null;

  const isBetter = (min: number, max: number, sum: number, cur: Candidate): boolean => {
    if (objective === "max-min") {
      const c = cmp(cur.min, min);
      if (c) return c < 0; // pior time mais forte
      // Empate no pior time: vale o que tem os outros times mais fortes (o time todo faz mais dano).
      // Com 2 times o outro é o `max`; com 3, o do meio sai da soma (sem ordenar nada a cada divisão).
      if (K === 3) {
        const d = cmp(cur.sorted[1]!, sum - min - max);
        if (d) return d < 0;
      }
      const d = cmp(cur.max, max);
      if (d) return d < 0;
      return false;
    }
    // "equal": times mais parecidos; depois, pior time mais forte
    for (const [x, y] of [[max - min, cur.max - cur.min], [cur.min, min]] as [number, number][]) {
      const c = cmp(x, y);
      if (c) return c < 0;
    }
    return false;
  };

  const floor = (): number => {
    let f = req === null ? -Infinity : req - EPS;
    if (best && objective === "max-min") f = Math.max(f, best.min - EPS);
    return f;
  };

  const leaf = () => {
    let min = Infinity;
    let max = -Infinity;
    let sum = 0;
    for (const t of totals) {
      if (t < min) min = t;
      if (t > max) max = t;
      sum += t;
    }
    if (req !== null && min < req - EPS) return;
    if (!best || isBetter(min, max, sum, best)) best = { groups: groups.map((g) => g.slice()), min, max, sorted: totals.slice().sort((x, y) => x - y) };
  };

  const pickGroup = (g: number, prevFirst: number) => {
    if (g === K) return leaf();
    const members = groups[g]!;
    const rec = (start: number, sum: number, lures: number) => {
      if (members.length === S) {
        if (rules.any && (lures < rules.min || lures > rules.max)) return;
        if (sum < floor()) return;
        totals[g] = sum;
        pickGroup(g + 1, members[0]!);
        return;
      }
      for (let i = start; i < N; i++) {
        if (used[i]) continue;
        if (members.length === 0 && i <= prevFirst) continue; // cada divisão só uma vez: o 1º de cada time vai crescendo
        const l = lures + (lure[i] ? 1 : 0);
        if (rules.any && l > rules.max) continue;
        used[i] = true;
        members.push(i);
        rec(i + 1, sum + dmg[i]!, l);
        members.pop();
        used[i] = false;
      }
    };
    rec(0, 0, 0);
  };
  pickGroup(0, -1);
  return best;
}

/** Aplica runa, berry e debuff ao dano de cada Pokémon da lista. */
function adjust(mons: readonly Mon[], runePct: number): Mon[] {
  // A runa vale para todos; a Brute Berry só para quem a usa. Os dois bônus somam (ex.: runa 6% + berry 5% = +11%).
  // O debuff (efetividade menor que a máxima) multiplica por cima dos bônus: dano × (1 + bônus) × (1 − debuff).
  return mons.map((m) => ({ ...m, dmg: round1(m.dmg * (1 + (runePct + (m.berry ? BRUTE_BERRY_PCT : 0)) / 100) * (1 - (m.debuff ?? 0) / 100)) }));
}

function toPlanParts(pool: readonly Mon[], cand: Candidate, flex: boolean): { teams: TeamPlan[]; bench: Mon[] } {
  const inTeam = new Set<number>();
  const teams = cand.groups.map((g) => {
    g.forEach((i) => inTeam.add(i));
    const raw = g.map((i) => pool[i]!);
    // Modo flexível: só 1 faz o lure por dupla (o de maior dano na ordem da Pokébar); o outro marcado joga como normal.
    const members = flex ? demoteExtraLures(raw) : raw;
    return { members, total: members.reduce((a, m) => a + m.dmg, 0) };
  });
  const bench = pool.filter((_, i) => !inTeam.has(i)).sort((a, b) => b.dmg - a.dmg);
  return { teams, bench };
}

/**
 * Escolhe os Pokémon da lista e os divide em times (sem repetir) de forma que todos os times batam `required`.
 * A lista pode ter mais Pokémon do que o time usa (6): o app escolhe quem entra. Com mais de 6 o critério é o
 * pior time mais forte possível ("max-min"); com exatamente 6 vale o `objective` pedido.
 */
export function solve(mons: readonly Mon[], opts: { required: number; mode: Mode; objective?: Objective; runePct?: number }): SolveResult {
  const { required, mode, objective = "equal", runePct = 0 } = opts;
  const { size: S, groups: K } = mode;
  const req = round1(required);
  const pool = adjust(mons, runePct);
  const N = pool.length;

  if (N < S * K) return { ok: false, kind: "count", message: minMonsMessage(mode, N) };

  const lureCount = pool.filter((p) => p.lure).length;
  const rules = lureRules(lureCount, mode);
  const dmg = pool.map((p) => p.dmg);
  const lure = pool.map((p) => p.lure);
  const effective: Objective = N > S * K ? "max-min" : objective;

  let plan: Plan | null = null;
  let fallback: Fallback | null = null;
  const cand = search(dmg, lure, mode, rules, req, effective);
  if (cand) {
    const { teams, bench } = toPlanParts(pool, cand, rules.flex);
    plan = { teams, spread: cand.max - cand.min, minMargin: cand.min - req, bench };
  } else {
    const fb = search(dmg, lure, mode, rules, null, "max-min");
    if (fb) {
      const { teams, bench } = toPlanParts(pool, fb, rules.flex);
      fallback = { teams, worst: fb.min, spread: fb.max - fb.min, bench };
    }
  }

  const chosen = (plan ?? fallback)?.teams.flatMap((t) => t.members) ?? pool;
  return {
    ok: true,
    required: req,
    plan,
    fallback,
    lureCount,
    runePct,
    berryCount: chosen.filter((p) => p.berry).length,
    debuffCount: chosen.filter((p) => (p.debuff ?? 0) > 0).length,
    flexLure: rules.flex,
    poolSize: N,
  };
}

export type HintTeam = { team: TeamPlan; missing: number; weakest: Mon | null };
/** Quando nada fecha: a melhor divisão possível e quanto falta para o hazard 0. */
export type Hint = { need: number; totalMissing: number; teams: HintTeam[]; bench: Mon[] };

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
  return { need, totalMissing: teams.reduce((a, x) => a + x.missing, 0), teams, bench: r.plan.bench };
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
  const first = MODES[0]!;
  if (mons.length < first.size * first.groups) return { countError: minMonsMessage(first, mons.length), modes: [] };

  const pool = adjust(mons, runePct);
  const dmg = pool.map((p) => p.dmg);
  const lure = pool.map((p) => p.lure);
  const lureCount = pool.filter((p) => p.lure).length;

  const modes = MODES.map<ModeAnalysis>((mode) => {
    // Uma busca só dá o melhor "pior time" possível; cada hazard fecha se o dano exigido cabe nele.
    const top = search(dmg, lure, mode, lureRules(lureCount, mode), null, "max-min");
    const ok: Record<number, boolean | null> = {};
    let best: number | null = null;
    for (const h of HAZARDS) {
      const closes = top !== null && top.min >= round1(requiredDamage(h)) - EPS;
      ok[h] = closes;
      if (closes) best = h;
    }
    let result: SolveOk | null = null;
    if (best !== null) {
      const r = solve(mons, { required: requiredDamage(best), mode, runePct });
      result = r.ok ? r : null;
    }
    return { mode, error: null, ok, best, result, hint: best === null ? buildHint(mons, mode, runePct) : null };
  });
  return { countError: null, modes };
}
