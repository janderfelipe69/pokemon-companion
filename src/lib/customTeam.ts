import { WILDCARD_SPECIES } from "@/config/teamPresets";
import { hitsOn, type Hit } from "@/lib/typeFinder";
import { TEAM_SIZE } from "@/lib/teamBuilder";
import { normalize } from "@/lib/pokemonFilters";
import type { PokedexEntry } from "@/types/pokedex";
import { POKEMON_TYPES, type PokemonType, type Tier } from "@/types/pokemon";

export { TEAM_SIZE };

/** Versão enxuta de um Pokémon do catálogo: é o que vai para o navegador na aba "Criar meu time". */
export type TeamOption = {
  id: string;
  /** Nome completo, como na lista: "Shiny Tauros". */
  name: string;
  /** Espécie sem variante, em minúsculas. Duas formas da mesma espécie não entram juntas no time. */
  species: string;
  tier: Tier | null;
  shiny: boolean;
  image: string | null;
  /** Tipagem original (defesa). */
  original: PokemonType[];
  /** Tipos de ataque das skills. */
  offensive: PokemonType[];
  /** Coringa (ex.: Smeargle): usa o tipo que a pessoa escolher. */
  wildcard: boolean;
};

/** Um espaço ocupado do time. `type` só vale para coringas. */
export type Slot = { id: string; type: PokemonType | null };
export type Slots = (Slot | null)[];

export const emptySlots = (): Slots => Array.from({ length: TEAM_SIZE }, () => null);

export const speciesOf = (name: string): string => name.replace(/^((shiny|mega)\s+)+/i, "").trim().toLowerCase();

export function toTeamOption(e: PokedexEntry): TeamOption {
  const p = e.pokemon;
  const name = p.sourceName ?? (p.variant ? `${p.variant} ${p.name}` : p.name);
  const species = speciesOf(p.name);
  return {
    id: p.id,
    name,
    species,
    tier: p.tier ?? null,
    shiny: p.variant === "Shiny" || /^shiny\s/i.test(name),
    image: e.image?.src ?? null,
    original: e.originalTypes ?? [],
    offensive: e.offensiveTypes,
    wildcard: WILDCARD_SPECIES.includes(species),
  };
}

/** Pode ser colocado no time? Precisa ter tipo de ataque (ou ser coringa). */
export const isUsable = (o: TeamOption): boolean => o.wildcard || o.offensive.length > 0;

/** Tipos com que o Pokémon ataca neste espaço. Coringa sem tipo escolhido = ainda indefinido (lista vazia). */
export function attackTypes(option: TeamOption, slot: Slot): PokemonType[] {
  return option.wildcard ? (slot.type ? [slot.type] : []) : option.offensive;
}

/** Busca por nome ignorando acento e maiúsculas. Cada palavra precisa aparecer; "sh" vale como "shiny". */
export function matchesQuery(option: TeamOption, query: string): boolean {
  const tokens = normalize(query).split(/\s+/).filter(Boolean);
  const name = normalize(option.name);
  return tokens.every((t) => name.includes(t) || (t === "sh" && option.shiny));
}

export type Member = { id: string; name: string; types: PokemonType[] };

export type MemberHit = Hit & { memberId: string };

export type TeamReach = {
  entry: PokedexEntry;
  /** O melhor tipo de cada Pokémon do time contra este alvo. */
  hits: MemberHit[];
  /** `true` = todos batem a efetividade máxima. */
  full: boolean;
};

export type TeamAnalysis = {
  /** Alvos que TODOS os Pokémon do time batem. */
  reached: TeamReach[];
  /** Alvos que ficam de fora. */
  missed: PokedexEntry[];
  /** Para cada Pokémon: quantos alvos o time bateria se ele saísse. Mostra quem está atrapalhando. */
  withoutCount: Record<string, number>;
};

/** O melhor ataque de cada Pokémon contra o alvo; `null` se algum não bate (então o time não caça esse alvo). */
function hitsFor(entry: PokedexEntry, members: Member[]): MemberHit[] | null {
  const defenders = entry.originalTypes ?? [];
  const hits: MemberHit[] = [];
  for (const m of members) {
    const best = hitsOn(defenders, m.types)[0];
    if (!best) return null;
    hits.push({ ...best, memberId: m.id });
  }
  return hits;
}

/**
 * O que o time caça: só entram os alvos que todos os Pokémon batem ao mesmo tempo (super efetivo).
 * Um Pokémon que não bate o alvo derruba o alvo inteiro, e é por isso que trocar um por outro tipo muda a lista.
 */
export function analyzeTeam(targets: PokedexEntry[], members: Member[]): TeamAnalysis {
  const reached: TeamReach[] = [];
  const missed: PokedexEntry[] = [];
  const withoutCount: Record<string, number> = Object.fromEntries(members.map((m) => [m.id, 0]));
  if (members.length === 0) return { reached, missed: [...targets], withoutCount };

  for (const entry of targets) {
    const hits = hitsFor(entry, members);
    if (hits) reached.push({ entry, hits, full: hits.every((h) => h.full) });
    else missed.push(entry);

    // Quem é o único que não bate este alvo? Sem ele, o time passaria a caçá-lo.
    if (members.length > 1) {
      const defenders = entry.originalTypes ?? [];
      const failing = members.filter((m) => hitsOn(defenders, m.types).length === 0);
      if (failing.length === 1) withoutCount[failing[0].id] += 1;
      else if (failing.length === 0) for (const m of members) withoutCount[m.id] += 1;
    }
  }
  return { reached, missed, withoutCount };
}

/** Tipos de ataque que o time usa, sem repetir, na ordem do jogo. */
export function teamTypes(members: Member[]): PokemonType[] {
  const used = new Set(members.flatMap((m) => m.types));
  return POKEMON_TYPES.filter((t) => used.has(t));
}

/* ---------- Endereço (?time=shiny-tauros,shiny-smeargle:ghost) ---------- */

export function serializeSlots(slots: Slots): string {
  return slots.flatMap((s) => (s ? [s.type ? `${s.id}:${s.type}` : s.id] : [])).join(",");
}

/** Lê o time do endereço. Ignora Pokémon que não existem, repetidos e o que passar de 6. */
export function parseSlots(value: string | null, options: Map<string, TeamOption>): Slots {
  const slots = emptySlots();
  if (!value) return slots;
  const validType = new Set<string>(POKEMON_TYPES);
  const species = new Set<string>();
  let i = 0;
  for (const part of value.split(",")) {
    if (i >= TEAM_SIZE) break;
    const [id, rawType] = part.trim().split(":");
    const option = options.get(id);
    if (!option || !isUsable(option) || species.has(option.species)) continue;
    species.add(option.species);
    const type = option.wildcard && rawType && validType.has(rawType) ? (rawType as PokemonType) : null;
    slots[i++] = { id, type };
  }
  return slots;
}
