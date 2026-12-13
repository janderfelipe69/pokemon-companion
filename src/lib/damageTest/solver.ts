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
export type Mon = {
  id: string | null;
  name: string;
  dmg: number;
  lure: boolean;
  berry?: boolean;
  debuff?: number;
  /** Dano do small combo (sem a skill mais longa), em k, se foi informado. */
  small?: number;
  /** Só no resultado do time do small combo: qual dano o Pokémon usa ("full" = tank, "small" = quem bate). */
  combo?: "full" | "small";
};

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
  /** Marcou mais lures do que times: todos os marcados podem ser tank. (Só no full combo.) */
  flexLure: boolean;
  /** Time do small combo: quem tanka usa o dano do full e quem bate usa o do small. */
  roleMode: boolean;
  /** Quantos Pokémon havia na lista (o app escolhe os melhores para o time). */
  poolSize: number;
};
export type SolveError = { ok: false; kind: "count" | "lure"; message: string };
export type SolveResult = SolveOk | SolveError;

/** Qual time montar: "full" = todos com o dano do full combo; "small" = tanks no full e quem bate no small. */
export type ComboKind = "full" | "small";

const EPS = 1e-9;
const cmp = (x: number, y: number) => (Math.abs(x - y) < EPS ? 0 : x - y);

/** No time do small combo, quantos Pokémon tankam (usam o dano do full); os outros 3 batem com o small. */
export const SMALL_TANKS = 3;

/** Mínimo de Pokémon na lista para montar o time. */
export const minMonsMessage = (mode: Mode, n: number) =>
  `O modo ${mode.label} usa ${mode.size * mode.groups} pokémons: coloque pelo menos ${mode.size * mode.groups} na lista, com o dano preenchido (você tem ${n}).`;

/** `sorted`: o total de cada time, do menor para o maior. `tanks`: (só no small) quem tanka em cada time. */
type Candidate = { groups: number[][]; min: number; max: number; sorted: number[]; tanks: number[][] };
type LureRules = { any: boolean; min: number; max: number; flex: boolean };
type Damages = {
  /** Dano com o full combo (já com runa, berry e debuff). */
  full: readonly number[];
  /** Dano de quem bate no small combo (o small se foi informado, senão o full). */
  hit: readonly number[];
  /** Pode bater no time do small: tem small preenchido, ou não é lure (aí bate com o dano do full). Lure sem small só tanka. */
  canHit: readonly boolean[];
  lure: readonly boolean[];
  /** true = time do small combo (tank no full, quem bate no small). */
  roles: boolean;
};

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
 *
 * Time do full combo (`roles` falso): todos entram com o dano do full.
 * Time do small combo (`roles` verdadeiro): em cada time, quem tanka (só quem está marcado como lure) entra com o dano
 * do full e quem bate entra com o dano do small. No máximo `SMALL_TANKS` (3) tankam; cada time precisa de pelo menos 1
 * tank (se há lures marcados para todos os times) e de pelo menos 1 Pokémon que bate. A busca escolhe quem tanka.
 *
 * Cada divisão é vista uma vez só (a ordem dos times não importa) e a busca corta os ramos que não podem ganhar.
 */
function search(d: Damages, mode: Mode, rules: LureRules, req: number | null, objective: Objective): Candidate | null {
  const { size: S, groups: K } = mode;
  const { full, hit, canHit, lure, roles } = d;
  const N = full.length;
  const used: boolean[] = new Array(N).fill(false);
  const groups: number[][] = Array.from({ length: K }, () => []);
  const totals: number[] = new Array(K).fill(0);
  // Só no small: o total do time para 0, 1, 2... tanks, e quantos tanks o time pode ter.
  const vals: number[][] = Array.from({ length: K }, () => []);
  const tLo: number[] = new Array(K).fill(0);
  const tHi: number[] = new Array(K).fill(0);
  const tv: number[] = new Array(K).fill(0);
  let best: Candidate | null = null;

  const isBetter = (min: number, max: number, sum: number, cur: Candidate): boolean => {
    if (objective === "max-min") {
      const c = cmp(cur.min, min);
      if (c) return c < 0; // pior time mais forte
      // Empate no pior time: vale o que tem os outros times mais fortes (o time todo faz mais dano).
      // Com 2 times o outro é o `max`; com 3, o do meio sai da soma (sem ordenar nada a cada divisão).
      if (K === 3) {
        const d2 = cmp(cur.sorted[1]!, sum - min - max);
        if (d2) return d2 < 0;
      }
      const d3 = cmp(cur.max, max);
      if (d3) return d3 < 0;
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

  /** Quem tanka em cada time: os lures sem small (que só tankam) e, para completar, os lures que mais ganham usando o full. */
  const tankersOf = (g: number): number[] => {
    const forced = groups[g]!.filter((i) => lure[i] && !canHit[i]);
    const optional = groups[g]!
      .filter((i) => lure[i] && canHit[i])
      .sort((a, b) => full[b]! - hit[b]! - (full[a]! - hit[a]!) || a - b)
      .slice(0, Math.max(0, tv[g]! - forced.length));
    return [...forced, ...optional];
  };

  const evaluate = () => {
    let min = Infinity;
    let max = -Infinity;
    let sum = 0;
    for (const t of totals) {
      if (t < min) min = t;
      if (t > max) max = t;
      sum += t;
    }
    if (req !== null && min < req - EPS) return;
    if (!best || isBetter(min, max, sum, best)) {
      best = { groups: groups.map((g) => g.slice()), min, max, sorted: totals.slice().sort((x, y) => x - y), tanks: roles ? groups.map((_, g) => tankersOf(g)) : [] };
    }
  };

  /** Small: escolhe quantos tanks cada time tem (no total, no máximo SMALL_TANKS). */
  const chooseTanks = (g: number, left: number) => {
    if (g === K) return evaluate();
    for (let t = tLo[g]!; t <= Math.min(tHi[g]!, left); t++) {
      tv[g] = t;
      totals[g] = vals[g]![t]!;
      chooseTanks(g + 1, left - t);
    }
  };

  const pickGroup = (g: number, prevFirst: number) => {
    if (g === K) return roles ? chooseTanks(0, SMALL_TANKS) : evaluate();
    const members = groups[g]!;
    const rec = (start: number, sum: number, lures: number) => {
      if (members.length === S) {
        if (!roles) {
          if (rules.any && (lures < rules.min || lures > rules.max)) return;
          if (sum < floor()) return;
          totals[g] = sum;
        } else {
          // Quem bate usa o small; os marcados como lure podem tankar e aí usam o full (no máximo S - 1 por time).
          // Lure sem small não bate (não tem dano de small): só entra tankando.
          let base = 0;
          let forced = 0;
          const gains: number[] = [];
          for (const i of members) {
            if (lure[i] && !canHit[i]) {
              base += full[i]!;
              forced++;
            } else {
              base += hit[i]!;
              if (lure[i]) gains.push(full[i]! - hit[i]!);
            }
          }
          gains.sort((x, y) => y - x);
          const lo = Math.max(rules.any ? rules.min : 0, forced);
          const hi = Math.min(S - 1, forced + gains.length, SMALL_TANKS);
          if (lo > hi) return;
          const v: number[] = [];
          v[forced] = base;
          for (let t = forced + 1; t <= hi; t++) v[t] = v[t - 1]! + gains[t - forced - 1]!;
          let top = -Infinity;
          for (let t = lo; t <= hi; t++) if (v[t]! > top) top = v[t]!;
          if (top < floor()) return;
          vals[g] = v;
          tLo[g] = lo;
          tHi[g] = hi;
        }
        pickGroup(g + 1, members[0]!);
        return;
      }
      for (let i = start; i < N; i++) {
        if (used[i]) continue;
        if (members.length === 0 && i <= prevFirst) continue; // cada divisão só uma vez: o 1º de cada time vai crescendo
        const l = lures + (lure[i] ? 1 : 0);
        if (!roles && rules.any && l > rules.max) continue;
        used[i] = true;
        members.push(i);
        rec(i + 1, sum + (roles ? 0 : full[i]!), l);
        members.pop();
        used[i] = false;
      }
    };
    rec(0, 0, 0);
  };
  pickGroup(0, -1);
  return best;
}

/** Aplica runa, berry e debuff ao dano (full e small) de cada Pokémon da lista. */
function adjust(mons: readonly Mon[], runePct: number): Mon[] {
  // A runa vale para todos; a Brute Berry só para quem a usa. Os dois bônus somam (ex.: runa 6% + berry 5% = +11%).
  // O debuff (efetividade menor que a máxima) multiplica por cima dos bônus: dano × (1 + bônus) × (1 − debuff).
  return mons.map((m) => {
    const factor = (1 + (runePct + (m.berry ? BRUTE_BERRY_PCT : 0)) / 100) * (1 - (m.debuff ?? 0) / 100);
    return { ...m, dmg: round1(m.dmg * factor), small: m.small === undefined ? undefined : round1(m.small * factor) };
  });
}

function toPlanParts(pool: readonly Mon[], cand: Candidate, flex: boolean, roles: boolean): { teams: TeamPlan[]; bench: Mon[] } {
  const inTeam = new Set<number>();
  const teams = cand.groups.map((g, gi) => {
    g.forEach((i) => inTeam.add(i));
    let members: Mon[];
    if (roles) {
      // Quem tanka fica com o lure e o dano do full; quem bate joga como normal, com o dano do small (ou do full, se não tem small).
      const tanks = new Set(cand.tanks[gi]);
      members = g.map((i) => {
        const m = pool[i]!;
        return tanks.has(i) ? { ...m, lure: true, combo: "full" as const } : { ...m, dmg: m.small ?? m.dmg, lure: false, combo: m.small !== undefined ? ("small" as const) : ("full" as const) };
      });
    } else {
      const raw = g.map((i) => pool[i]!);
      // Modo flexível: só 1 faz o lure por dupla (o de maior dano na ordem da Pokébar); o outro marcado joga como normal.
      members = flex ? demoteExtraLures(raw) : raw;
    }
    return { members, total: members.reduce((a, m) => a + m.dmg, 0) };
  });
  const bench = pool.filter((_, i) => !inTeam.has(i)).sort((a, b) => b.dmg - a.dmg);
  return { teams, bench };
}

function damagesOf(pool: readonly Mon[], roles: boolean): Damages {
  return { full: pool.map((p) => p.dmg), hit: pool.map((p) => p.small ?? p.dmg), canHit: pool.map((p) => p.small !== undefined || !p.lure), lure: pool.map((p) => p.lure), roles };
}

/**
 * Escolhe os Pokémon da lista e os divide em times (sem repetir) de forma que todos os times batam `required`.
 * A lista pode ter mais Pokémon do que o time usa (6): o app escolhe quem entra. Com mais de 6 (ou no time do small)
 * o critério é o pior time mais forte possível ("max-min"); no time do full com exatamente 6 vale o `objective` pedido.
 * `combo` "small": monta o time do small combo (tanks com o dano do full, quem bate com o do small).
 */
export function solve(mons: readonly Mon[], opts: { required: number; mode: Mode; objective?: Objective; runePct?: number; combo?: ComboKind }): SolveResult {
  const { required, mode, objective = "equal", runePct = 0, combo = "full" } = opts;
  const { size: S, groups: K } = mode;
  const roles = combo === "small";
  const req = round1(required);
  const pool = adjust(mons, runePct);
  const N = pool.length;

  if (N < S * K) return { ok: false, kind: "count", message: minMonsMessage(mode, N) };

  const lureCount = pool.filter((p) => p.lure).length;
  const rules = lureRules(lureCount, mode);
  const d = damagesOf(pool, roles);
  // Lista maior que o time, ou time do small (onde a escolha de quem tanka muda muito o dano): sempre o pior time mais forte.
  const effective: Objective = N > S * K || roles ? "max-min" : objective;

  let plan: Plan | null = null;
  let fallback: Fallback | null = null;
  const cand = search(d, mode, rules, req, effective);
  if (cand) {
    const { teams, bench } = toPlanParts(pool, cand, rules.flex, roles);
    plan = { teams, spread: cand.max - cand.min, minMargin: cand.min - req, bench };
  } else {
    const fb = search(d, mode, rules, null, "max-min");
    if (fb) {
      const { teams, bench } = toPlanParts(pool, fb, rules.flex, roles);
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
    flexLure: rules.flex && !roles,
    roleMode: roles,
    poolSize: N,
  };
}

export type HintTeam = { team: TeamPlan; missing: number; weakest: Mon | null };
/** Quando nada fecha: a melhor divisão possível e quanto falta para o hazard 0. */
export type Hint = { need: number; totalMissing: number; teams: HintTeam[]; bench: Mon[] };

function buildHint(mons: readonly Mon[], mode: Mode, runePct: number, combo: ComboKind): Hint | null {
  const r = solve(mons, { required: 0, mode, objective: "max-min", runePct, combo });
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

/** Roda todos os hazards nos dois modos (3x3 e 2x2x2) para a lista de Pokémon. `combo` "small" monta o time do small combo. */
export function analyze(mons: readonly Mon[], runePct: number, combo: ComboKind = "full"): Analysis {
  const first = MODES[0]!;
  if (mons.length < first.size * first.groups) return { countError: minMonsMessage(first, mons.length), modes: [] };

  const roles = combo === "small";
  const pool = adjust(mons, runePct);
  const d = damagesOf(pool, roles);
  const lureCount = pool.filter((p) => p.lure).length;

  const modes = MODES.map<ModeAnalysis>((mode) => {
    // Uma busca só dá o melhor "pior time" possível; cada hazard fecha se o dano exigido cabe nele.
    const top = search(d, mode, lureRules(lureCount, mode), null, "max-min");
    const ok: Record<number, boolean | null> = {};
    let best: number | null = null;
    for (const h of HAZARDS) {
      const closes = top !== null && top.min >= round1(requiredDamage(h)) - EPS;
      ok[h] = closes;
      if (closes) best = h;
    }
    let result: SolveOk | null = null;
    if (best !== null) {
      const r = solve(mons, { required: requiredDamage(best), mode, runePct, combo });
      result = r.ok ? r : null;
    }
    return { mode, error: null, ok, best, result, hint: best === null ? buildHint(mons, mode, runePct, combo) : null };
  });
  return { countError: null, modes };
}
