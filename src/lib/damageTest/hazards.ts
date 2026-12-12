/**
 * Dano (em k) que cada time precisa bater em cada hazard (a "Bênção de Arceus" do jogo). Os hazards 6 a 9 e 16 são estimados.
 * Do 18 ao 30 ainda não há dano medido: ficam fora desta tabela e, por isso, fora da conta do teste de dano.
 */
export const HAZARD_DAMAGE: Readonly<Record<number, number>> = {
  0: 560, 1: 578, 2: 596, 3: 614, 4: 632, 5: 650, 6: 663, 7: 676, 8: 689,
  9: 702, 10: 715, 11: 730, 12: 740, 13: 755, 14: 765, 15: 780, 16: 812, 17: 845,
};

/** Hazards com dano exigido conhecido: são os que o teste de dano consegue calcular. */
export const HAZARDS: readonly number[] = Object.keys(HAZARD_DAMAGE).map(Number).sort((a, b) => a - b);

/** Maior nível de hazard do jogo. */
export const MAX_HAZARD = 30;

/** Todos os níveis (0 a 30), para a tabela de efeitos. */
export const HAZARD_LEVELS: readonly number[] = Array.from({ length: MAX_HAZARD + 1 }, (_, i) => i);

export const hasDamage = (hazard: number): boolean => hazard in HAZARD_DAMAGE;

export const ESTIMATED_HAZARDS: ReadonlySet<number> = new Set([6, 7, 8, 9, 16]);

export const requiredDamage = (hazard: number): number => HAZARD_DAMAGE[hazard] ?? 0;

/**
 * Drops liberados (confirmado nos prints do jogo): Legend a partir do nível 5; Mythic e Sealed Legend/Mythic a partir do 10.
 * Os de níveis menores continuam valendo nos maiores.
 */
export const dropsFor = (hazard: number): string => (hazard >= 10 ? "Legend + Mythic + Sealed Legend/Mythic" : hazard >= 5 ? "Legend" : "—");

/**
 * "Recompensas" como a janela Bênçãos de Arceus mostra. Níveis 0 a 4 e 10 a 15 vêm direto dos prints do jogo;
 * o texto dos níveis 5 a 9 é deduzido (ainda não conferido no jogo).
 */
export function rewardsFor(hazard: number): string[] {
  if (hazard >= 10) return ["Pode dropar Sealed Legend", "Pode dropar Sealed Mythic"];
  if (hazard >= 5) return ["Pode dropar Legend", "Desbloqueie a Mythic nível 10"];
  return ["Desbloqueie a Legend nível 5", "Desbloqueie a Mythic nível 10"];
}

/** Evasão e precisão selvagem (em %): começam no nível 5 com 1% e sobem 1% por nível (o jogo mostra 6% no 10, 10% no 14 e 11% no 15). */
export const wildChance = (hazard: number): number => (hazard < 5 ? 0 : hazard - 4);

/** Precision que o time precisa ter: 5 por 1% de evasão selvagem. */
export const precisionFor = (hazard: number): number => (hazard < 5 ? 0 : 5 * (hazard - 4));

/** "+15%", "-3%"… (vírgula decimal; 0 vira "0%"). */
export const signedPercent = (value: number, sign: "+" | "-"): string => (value ? `${sign}${String(value).replace(".", ",")}%` : "0%");

/** Cada nível de hazard soma o mesmo padrão de efeitos. */
export function effectsOf(hazard: number) {
  return {
    damageDealt: signedPercent(3 * hazard, "-"),
    damageTaken: signedPercent(5 * hazard, "+"),
    crit: signedPercent(hazard, "-"),
    critTaken: signedPercent(hazard, "+"),
    xp: signedPercent(5 * hazard, "+"),
    loot: signedPercent(0.5 * hazard, "+"),
    shiny: signedPercent(2 * hazard, "+"),
    wild: hazard < 5 ? "—" : `${wildChance(hazard)}%`,
  };
}

/** Linhas de "Bônus" como o jogo escreve. */
export function bonusLines(hazard: number): string[] {
  const fx = effectsOf(hazard);
  return [`${fx.xp} de experiência adicional`, `${fx.loot} de saque adicional`, `${fx.shiny} de Amuleto Shiny`];
}

/** Linhas de "Penalidades" como o jogo escreve (a evasão e a precisão selvagem só aparecem a partir do nível 5). */
export function penaltyLines(hazard: number): string[] {
  const fx = effectsOf(hazard);
  const lines = [`${fx.damageDealt} de dano causado`, `${fx.damageTaken} de dano recebido`, `${fx.crit} de chance crítica`, `${fx.critTaken} de sofrer golpes críticos`];
  if (hazard >= 5) lines.push(`Chance evasão selvagem: ${fx.wild}`, `Chance precisão selvagem: ${fx.wild}`);
  return lines;
}
