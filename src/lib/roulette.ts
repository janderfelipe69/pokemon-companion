/** Cores das fatias da roleta (vivas, no estilo de programa de auditório). */
export const SLICE_COLORS = ["#e8453c", "#f2b84b", "#43d0b4", "#4c8dff", "#a05cf0", "#ff7ab6", "#7ccf4a", "#ff8f3a"] as const;

/** Cor da fatia `i` de `n`. A última nunca repete a cor da primeira, já que elas se encostam. */
export function sliceColor(i: number, n: number): string {
  let c = i % SLICE_COLORS.length;
  if (n > 1 && i === n - 1 && c === 0) c = SLICE_COLORS.length >> 1;
  return SLICE_COLORS[c]!;
}

/** Número aleatório em [0, 1) com a fonte do navegador (não é o Math.random). */
export function randomFloat(): number {
  const buf = new Uint32Array(1);
  globalThis.crypto.getRandomValues(buf);
  return buf[0]! / 2 ** 32;
}

/** Chance de cada Pokémon, em %: todos iguais, 100 dividido pela quantidade. */
export const chanceOf = (n: number): number => (n > 0 ? 100 / n : 0);

/** "33,3333%": até 4 casas, sem zeros sobrando (50% fica "50%"). */
export function formatChance(n: number): string {
  return `${new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 4 }).format(chanceOf(n))}%`;
}

/**
 * Qual fatia está sob o ponteiro (no topo). A fatia 0 começa no topo e as outras seguem no sentido horário.
 * `rotation` é quanto a roleta já girou no sentido horário, em graus.
 */
export function indexAt(rotation: number, n: number): number {
  const under = (((360 - (rotation % 360)) % 360) + 360) % 360;
  return Math.min(n - 1, Math.floor(under / (360 / n)));
}

export type SpinPlan = { winner: number; finalRotation: number };

/**
 * Sorteia o vencedor (todos com a mesma chance) e calcula onde a roleta precisa parar.
 * O ponteiro para dentro da fatia sorteada (longe das bordas), depois de várias voltas completas.
 */
export function planSpin(current: number, n: number, rand: () => number = randomFloat): SpinPlan {
  const winner = Math.min(n - 1, Math.floor(rand() * n));
  const step = 360 / n;
  const target = winner * step + step * (0.12 + 0.76 * rand());
  const base = ((((-target - current) % 360) + 360) % 360);
  const turns = 6 + Math.floor(rand() * 4);
  return { winner, finalRotation: current + turns * 360 + base };
}

/** Desacelera suave até parar. `t` vai de 0 a 1. */
export const easeOutCubic = (t: number): number => 1 - Math.pow(1 - t, 3);
