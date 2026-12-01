"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Link2, Plus, Search, Trash2, TriangleAlert, X } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Dialog } from "@/components/ui/Dialog";
import { PokemonImage } from "@/components/pokedex/PokemonImage";
import { TypeBadge } from "@/components/pokedex/TypeBadge";
import { TypeIcon } from "@/components/pokedex/TypeIcon";
import { typeInfo } from "@/config/pokemonTypes";
import { tierColors, tierLabel } from "@/config/tiers";
import {
  analyzeTeam,
  attackTypes,
  emptySlots,
  isUsable,
  matchesQuery,
  parseSlots,
  serializeSlots,
  teamTypes,
  TEAM_SIZE,
  type Member,
  type Slots,
  type TeamOption,
  type TeamReach,
} from "@/lib/customTeam";
import { normalize } from "@/lib/pokemonFilters";
import type { PokedexEntry } from "@/types/pokedex";
import { POKEMON_TYPES, TIERS, type PokemonType, type Tier } from "@/types/pokemon";
import { EffectBadge } from "./EffectBadge";

const STORAGE_KEY = "pc:meu-time";
const PAGE = 48;

const chip = (active: boolean) =>
  `rounded-full border px-3 py-1 text-xs font-medium transition-colors ${active ? "border-gold bg-gold/10 text-gold" : "border-line bg-raised text-muted hover:border-gold/50 hover:text-fg"}`;

function TierDot({ tier }: { tier: TeamOption["tier"] }) {
  const key = tier ?? "undefined";
  return (
    <span className="flex items-center gap-1.5 text-xs text-muted">
      <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: tierColors[key] }} />
      {tierLabel(key)}
    </span>
  );
}

/* ---------- Escolha do Pokémon ---------- */

function Picker({ options, taken, onPick }: { options: TeamOption[]; taken: Set<string>; onPick: (o: TeamOption) => void }) {
  const [query, setQuery] = useState("");
  const [form, setForm] = useState<"" | "shiny" | "normal">("");
  const [type, setType] = useState<PokemonType | "">("");
  const [tier, setTier] = useState<Tier | "">("");
  const [limit, setLimit] = useState(PAGE);

  const list = useMemo(
    () =>
      options.filter(
        (o) =>
          matchesQuery(o, query) &&
          (form === "" || (form === "shiny") === o.shiny) &&
          (!tier || o.tier === tier) &&
          (!type || o.wildcard || o.offensive.includes(type)),
      ),
    [options, query, form, type, tier],
  );
  // Só os tiers que existem na lista, na ordem do jogo.
  const tiersInList = useMemo(() => TIERS.filter((t) => options.some((o) => o.tier === t)), [options]);
  const q = normalize(query);

  return (
    <div className="space-y-4 p-4 sm:p-6">
      <h2 className="pr-10 text-lg font-semibold">Escolher Pokémon</h2>
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <span className="relative block min-w-56 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <input
            type="search"
            autoFocus
            value={query}
            onChange={(e) => { setQuery(e.target.value); setLimit(PAGE); }}
            placeholder="Ex.: Shiny Tauros ou sh tauros"
            aria-label="Buscar Pokémon"
            className="w-full rounded-lg border border-line bg-raised py-2.5 pl-9 pr-3 text-sm text-fg placeholder:text-muted"
          />
        </span>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Forma">
          {([["", "Todos"], ["shiny", "Shiny"], ["normal", "Normal"]] as const).map(([id, label]) => (
            <button key={id} type="button" className={chip(form === id)} aria-pressed={form === id} onClick={() => { setForm(id); setLimit(PAGE); }}>
              {label}
            </button>
          ))}
        </div>
        <select
          value={tier}
          onChange={(e) => { setTier(e.target.value as Tier | ""); setLimit(PAGE); }}
          aria-label="Tier"
          className="rounded-lg border border-line bg-raised px-3 py-2.5 text-sm text-fg"
        >
          <option value="">Qualquer tier</option>
          {tiersInList.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
        <select
          value={type}
          onChange={(e) => { setType(e.target.value as PokemonType | ""); setLimit(PAGE); }}
          aria-label="Tipo de ataque"
          className="rounded-lg border border-line bg-raised px-3 py-2.5 text-sm text-fg"
        >
          <option value="">Qualquer tipo de ataque</option>
          {POKEMON_TYPES.map((t) => (
            <option key={t} value={t}>{typeInfo[t].label}</option>
          ))}
        </select>
      </div>

      <p className="text-xs text-muted">{list.length} {list.length === 1 ? "Pokémon" : "Pokémon"}{q ? ` para “${query.trim()}”` : ""}</p>

      {list.length === 0 ? (
        <p className="rounded-lg border border-line bg-raised p-4 text-sm text-muted">Nenhum Pokémon encontrado para essa busca.</p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {list.slice(0, limit).map((o) => {
            const blocked = !isUsable(o) ? "Sem tipo de ataque cadastrado" : taken.has(o.id) ? "Já está no time" : null;
            return (
              <li key={o.id}>
                <button
                  type="button"
                  disabled={!!blocked}
                  onClick={() => onPick(o)}
                  className="flex h-full w-full flex-col overflow-hidden rounded-xl border border-line bg-raised text-left transition-colors enabled:hover:border-gold/50 disabled:opacity-50"
                >
                  <PokemonImage key={o.image} src={o.image} alt={o.name} />
                  <div className="flex flex-1 flex-col gap-1.5 p-2.5">
                    <p className="text-sm font-semibold leading-snug">{o.name}</p>
                    <TierDot tier={o.tier} />
                    <div className="flex flex-wrap gap-1">
                      {o.wildcard ? <Badge tone="muted">Qualquer tipo</Badge> : o.offensive.map((t) => <TypeBadge key={t} type={t} />)}
                    </div>
                    {blocked && <p className="mt-auto text-[11px] text-gold">{blocked}</p>}
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {list.length > limit && (
        <button type="button" onClick={() => setLimit((n) => n + PAGE)} className="w-full rounded-lg border border-line bg-raised py-2.5 text-sm text-muted hover:border-gold/50 hover:text-fg">
          Mostrar mais ({list.length - limit})
        </button>
      )}
    </div>
  );
}

/* ---------- Cartão de cada Pokémon do time ---------- */

type CardProps = {
  index: number;
  option: TeamOption | null;
  type: PokemonType | null;
  /** Quantos alvos o time bateria sem este Pokémon (só com 2 ou mais no time). */
  without: number | null;
  current: number;
  onOpen: () => void;
  onRemove: () => void;
  onType: (t: PokemonType) => void;
};

function SlotCard({ index, option, type, without, current, onOpen, onRemove, onType }: CardProps) {
  if (!option) {
    return (
      <li>
        <button
          type="button"
          onClick={onOpen}
          className="flex h-full min-h-56 w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-line bg-raised/40 p-3 text-sm text-muted transition-colors hover:border-gold/60 hover:text-gold"
        >
          <span className="grid size-11 place-items-center rounded-full border border-current">
            <Plus className="size-5" aria-hidden />
          </span>
          Pokémon {index + 1}
        </button>
      </li>
    );
  }
  const types = option.wildcard ? (type ? [type] : []) : option.offensive;
  const blocking = without !== null && without > current;
  return (
    <li className={`relative flex flex-col overflow-hidden rounded-xl border bg-raised ${blocking ? "border-gold/60" : "border-line"}`}>
      <button type="button" onClick={onRemove} aria-label={`Tirar ${option.name} do time`} className="absolute right-2 top-2 z-10 grid size-7 place-items-center rounded-lg bg-ink/70 text-muted hover:text-fg">
        <X className="size-4" aria-hidden />
      </button>
      <button type="button" onClick={onOpen} className="text-left" aria-label={`Trocar ${option.name}`}>
        <PokemonImage key={option.image} src={option.image} alt={option.name} />
      </button>
      <div className="flex flex-1 flex-col gap-2 p-2.5">
        <p className="text-sm font-semibold leading-snug">{option.name}</p>
        <TierDot tier={option.tier} />
        <div className="space-y-1">
          <p className="text-[11px] uppercase tracking-wide text-muted">Ataca com</p>
          {option.wildcard ? (
            <div className="space-y-1.5">
              <select
                value={type ?? ""}
                onChange={(e) => onType(e.target.value as PokemonType)}
                aria-label={`Tipo de ataque de ${option.name}`}
                className="w-full rounded-lg border border-line bg-panel px-2 py-1.5 text-sm text-fg"
              >
                <option value="" disabled>Escolha o tipo</option>
                {POKEMON_TYPES.map((t) => (
                  <option key={t} value={t}>{typeInfo[t].label}</option>
                ))}
              </select>
              {!type && <p className="flex items-center gap-1 text-[11px] text-gold"><TriangleAlert className="size-3.5" aria-hidden /> Fora da conta até escolher</p>}
            </div>
          ) : (
            <div className="flex flex-wrap gap-1">{types.map((t) => <TypeBadge key={t} type={t} />)}</div>
          )}
        </div>
        {without !== null && (
          <p className={`mt-auto border-t border-line pt-2 text-[11px] leading-snug ${blocking ? "text-gold" : "text-muted"}`}>
            {blocking ? `Está limitando: sem ele o time caçaria ${without}` : "Entra em tudo que o time caça"}
          </p>
        )}
      </div>
    </li>
  );
}

/* ---------- Resultado: o que o time caça ---------- */

function TargetCard({ item, onPick }: { item: TeamReach; onPick: (id: string) => void }) {
  const { entry, hits, full } = item;
  const { pokemon: p } = entry;
  const weaker = hits.filter((h) => !h.full).length;
  const usedTypes = [...new Set(hits.map((h) => h.type))];
  return (
    <li>
      <button type="button" onClick={() => onPick(p.id)} title="Montar times para caçar este Pokémon" className="flex h-full w-full flex-col overflow-hidden rounded-xl border border-line bg-raised text-left transition-colors hover:border-gold/50">
        <PokemonImage key={entry.image?.src} src={entry.image?.src ?? null} alt={p.sourceName ?? p.name} />
        <div className="flex flex-1 flex-col gap-2 p-2.5">
          <p className="text-sm font-semibold leading-snug">{p.sourceName ?? p.name}</p>
          <TierDot tier={p.tier ?? null} />
          <div className="flex flex-wrap gap-1">{entry.originalTypes?.map((t) => <TypeBadge key={t} type={t} />)}</div>
          <div className="mt-auto flex flex-wrap items-center gap-1 border-t border-line pt-2">
            {usedTypes.map((t) => <TypeIcon key={t} type={t} className="size-5" />)}
            <EffectBadge level={full ? "x2" : "x1.5"} full={full} />
            {!full && <span className="text-[11px] text-muted">{weaker} de {hits.length} no 1.5x</span>}
          </div>
        </div>
      </button>
    </li>
  );
}

function ReachSection({ title, subtitle, items, onPick }: { title: string; subtitle: string; items: TeamReach[]; onPick: (id: string) => void }) {
  const full = items.filter((r) => r.full);
  const partial = items.filter((r) => !r.full);
  const groups = [
    { label: "Efetividade máxima (2x)", list: full },
    { label: "Com algum Pokémon no 1.5x", list: partial },
  ].filter((g) => g.list.length > 0);
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h3 className="text-base font-semibold">{title}</h3>
        <Badge tone={items.length > 0 ? "teal" : "muted"}>{items.length}</Badge>
        <span className="text-xs text-muted">{subtitle}</span>
      </div>
      {groups.length === 0 ? (
        <p className="rounded-lg border border-line bg-raised p-3 text-sm text-muted">Nenhum alvo desta lista.</p>
      ) : (
        groups.map((g) => (
          <div key={g.label} className="space-y-2">
            <p className="text-xs font-medium text-muted">{g.label} · {g.list.length}</p>
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
              {g.list.map((r) => <TargetCard key={r.entry.pokemon.id} item={r} onPick={onPick} />)}
            </ul>
          </div>
        ))
      )}
    </section>
  );
}

/* ---------- Aba ---------- */

type Props = {
  options: TeamOption[];
  /** Caças normais (Mythic, Legendary, Ultra Rare). */
  hunts: PokedexEntry[];
  /** Megas caçados em DZ nas caças Sealed. */
  sealed: PokedexEntry[];
  /** Clicar num alvo leva ao montador de times com ele escolhido. */
  onPick: (id: string) => void;
};

export function MyTeam({ options, hunts, sealed, onPick }: Props) {
  const byId = useMemo(() => new Map(options.map((o) => [o.id, o])), [options]);
  const [slots, setSlots] = useState<Slots>(emptySlots);
  const [picking, setPicking] = useState<number | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [copied, setCopied] = useState(false);

  // Lê o time do endereço (link compartilhado) ou, se não houver, o último time deste navegador.
  useEffect(() => {
    let fromUrl = new URLSearchParams(window.location.search).get("time");
    if (!fromUrl) {
      try { fromUrl = window.localStorage.getItem(STORAGE_KEY); } catch { /* sem acesso ao armazenamento */ }
    }
    setSlots(parseSlots(fromUrl, byId));
    setLoaded(true);
  }, [byId]);

  // Guarda no endereço (para mandar o link) e no navegador.
  useEffect(() => {
    if (!loaded) return;
    const value = serializeSlots(slots);
    const url = new URL(window.location.href);
    if (value) url.searchParams.set("time", value);
    else url.searchParams.delete("time");
    window.history.replaceState(null, "", url);
    try {
      if (value) window.localStorage.setItem(STORAGE_KEY, value);
      else window.localStorage.removeItem(STORAGE_KEY);
    } catch { /* sem acesso ao armazenamento */ }
  }, [loaded, slots]);

  const filled = useMemo(() => slots.flatMap((s, i) => (s && byId.get(s.id) ? [{ i, slot: s, option: byId.get(s.id)! }] : [])), [slots, byId]);
  const taken = useMemo(() => new Set(filled.filter((f) => f.i !== picking).map((f) => f.option.id)), [filled, picking]);

  // Só entram na conta os Pokémon com tipo de ataque definido (coringa sem tipo ainda não conta).
  const members = useMemo<Member[]>(
    () =>
      filled.flatMap((f) => {
        const types = attackTypes(f.option, f.slot);
        return types.length > 0 ? [{ id: f.option.id, name: f.option.name, types }] : [];
      }),
    [filled],
  );
  const analysisHunts = useMemo(() => analyzeTeam(hunts, members), [hunts, members]);
  const analysisSealed = useMemo(() => analyzeTeam(sealed, members), [sealed, members]);
  const types = teamTypes(members);
  const total = analysisHunts.reached.length + analysisSealed.reached.length;
  const pending = filled.length - members.length;

  const setSlot = (i: number, value: Slots[number]) => setSlots((old) => old.map((s, k) => (k === i ? value : s)));
  const choose = (o: TeamOption) => {
    if (picking === null) return;
    setSlot(picking, { id: o.id, type: null });
    setPicking(null);
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch { /* sem permissão da área de transferência */ }
  };

  // Alvos que o time ganharia sem cada Pokémon (somando caças e Sealed).
  const without = (id: string) => (analysisHunts.withoutCount[id] ?? 0) + (analysisSealed.withoutCount[id] ?? 0);
  const showWithout = members.length > 1;

  return (
    <div className="space-y-6">
      <Card>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-3 text-lg font-semibold">
            <span className="grid size-7 place-items-center rounded-full bg-gold/15 text-sm text-gold">1</span> Seu time
            <Badge tone={filled.length === TEAM_SIZE ? "teal" : "muted"}>{filled.length}/{TEAM_SIZE}</Badge>
          </h2>
          <div className="flex flex-wrap items-center gap-4 text-sm">
            {filled.length > 0 && (
              <>
                <button type="button" onClick={copy} className="inline-flex items-center gap-1.5 text-muted hover:text-gold">
                  {copied ? <Check className="size-4" aria-hidden /> : <Link2 className="size-4" aria-hidden />}
                  {copied ? "Link copiado" : "Copiar link do time"}
                </button>
                <button type="button" onClick={() => setSlots(emptySlots())} className="inline-flex items-center gap-1.5 text-muted hover:text-gold">
                  <Trash2 className="size-4" aria-hidden /> Limpar time
                </button>
              </>
            )}
          </div>
        </div>

        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
          {slots.map((s, i) => {
            const option = s ? byId.get(s.id) ?? null : null;
            return (
              <SlotCard
                key={i}
                index={i}
                option={option}
                type={s?.type ?? null}
                without={option && showWithout && members.some((m) => m.id === option.id) ? without(option.id) : null}
                current={total}
                onOpen={() => setPicking(i)}
                onRemove={() => setSlot(i, null)}
                onType={(t) => s && setSlot(i, { ...s, type: t })}
              />
            );
          })}
        </ul>

        {types.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4">
            <span className="text-sm text-muted">Tipos de ataque do time:</span>
            {types.map((t) => <TypeBadge key={t} type={t} />)}
          </div>
        )}
      </Card>

      <Card>
        <h2 className="mb-1 flex items-center gap-3 text-lg font-semibold">
          <span className="grid size-7 place-items-center rounded-full bg-gold/15 text-sm text-gold">2</span> O que esse time caça
          {members.length > 0 && <Badge tone={total > 0 ? "teal" : "gold"}>{total}</Badge>}
        </h2>
        <p className="mb-5 text-sm text-muted">
          Só entra o Pokémon que <strong className="font-medium text-fg">todos</strong> do time batem com super efetividade ao mesmo tempo. Clique em um alvo para montar os times dele.
        </p>

        {members.length === 0 ? (
          <p className="rounded-lg border border-dashed border-line p-6 text-center text-sm text-muted">
            {pending > 0 ? "Escolha o tipo de ataque do coringa para ver o resultado." : "Escolha os Pokémon do time. O resultado aparece aqui e muda a cada Pokémon que você coloca ou tira."}
          </p>
        ) : (
          <div className="space-y-8">
            {(filled.length < TEAM_SIZE || pending > 0) && (
              <p className="flex items-start gap-2 rounded-lg border border-gold/30 bg-gold/5 p-3 text-sm text-muted">
                <TriangleAlert className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden />
                <span>
                  {filled.length < TEAM_SIZE ? `Faltam ${TEAM_SIZE - filled.length} Pokémon para fechar o time. ` : ""}
                  {pending > 0 ? "Há coringa sem tipo escolhido (fora da conta). " : ""}
                  Quanto mais Pokémon, menos alvos sobram, então esta lista ainda pode diminuir.
                </span>
              </p>
            )}

            {total === 0 ? (
              <div className="rounded-lg border border-line bg-raised p-5">
                <p className="font-medium">Esse time não caça nada.</p>
                <p className="mt-1 text-sm text-muted">Não existe alvo que todos os Pokémon batem juntos.</p>
                {showWithout && members.some((m) => without(m.id) > 0) && (
                  <ul className="mt-3 space-y-1 text-sm">
                    {members
                      .filter((m) => without(m.id) > 0)
                      .sort((a, b) => without(b.id) - without(a.id))
                      .map((m) => (
                        <li key={m.id} className="text-muted">
                          Sem <strong className="font-medium text-fg">{m.name}</strong>, o time caçaria <strong className="font-medium text-gold">{without(m.id)}</strong>.
                        </li>
                      ))}
                  </ul>
                )}
              </div>
            ) : (
              <>
                <ReachSection title="Caças" subtitle="Mythic, Legendary e Ultra Rare" items={analysisHunts.reached} onPick={onPick} />
                {sealed.length > 0 && <ReachSection title="Sealed (Megas em DZ)" subtitle="Megas das caças Sealed" items={analysisSealed.reached} onPick={onPick} />}
              </>
            )}
          </div>
        )}
      </Card>

      <Dialog open={picking !== null} onClose={() => setPicking(null)} title="Escolher Pokémon" size="wide">
        <Picker options={options} taken={taken} onPick={choose} />
      </Dialog>
    </div>
  );
}
