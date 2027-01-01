"use client";

import { useMemo, useState } from "react";
import { SearchX } from "lucide-react";
import { DropsDialog } from "@/components/drops/DropsDialog";
import { useDropsNav } from "@/components/drops/useDropsNav";
import { Dialog } from "@/components/ui/Dialog";
import { Button } from "@/components/ui/Button";
import { DataTable } from "@/components/ui/DataTable";
import { EmptyState } from "@/components/ui/EmptyState";
import { ResultsBar, type ActiveFilter } from "@/components/ui/ResultsBar";
import { SortControl, type Direction } from "@/components/ui/SortControl";
import { Toggle } from "@/components/ui/Toggle";
import { FilterBar } from "@/components/ui/FilterBar";
import { SearchField } from "@/components/ui/SearchField";
import { SelectField } from "@/components/ui/SelectField";
import { tierLabel } from "@/config/tiers";
import {
  emptyPokedexFilters, filterEntries, NORMAL_VARIANT, sortEntries, variantOptions, type PokedexFilters, type PokedexSort,
} from "@/lib/pokedexFilters";
import { indexDrops, type DropsClientData } from "@/lib/drops/types";
import { TIER_KEYS, tierKeyOf } from "@/lib/tierFilters";
import type { PokedexEntry } from "@/types/pokedex";
import { PokemonCard } from "./PokemonCard";
import { PokemonDetail } from "./PokemonDetail";
import { TypeBadge } from "./TypeBadge";
import { typeInfo } from "@/config/pokemonTypes";
import { TypeSelect } from "./TypeSelect";

const PAGE_SIZE = 48;

const SORTS = [
  { id: "list", label: "Ordem do catálogo" },
  { id: "name", label: "Nome" },
  { id: "dex", label: "Número da Pokédex" },
  { id: "tier", label: "Tier (raridade)" },
] as const;

export function PokedexBrowser({ entries, drops }: { entries: PokedexEntry[]; drops?: DropsClientData }) {
  const [filters, setFilters] = useState<PokedexFilters>(emptyPokedexFilters);
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [sort, setSort] = useState<PokedexSort>("list");
  const [direction, setDirection] = useState<Direction>("asc");
  const [view, setView] = useState<"cards" | "table">("cards");
  const dropsNav = useDropsNav();
  const dropsIndex = useMemo(() => (drops ? indexDrops(drops) : undefined), [drops]);

  const variants = useMemo(() => variantOptions(entries), [entries]);
  const results = useMemo(() => sortEntries(filterEntries(entries, filters), sort, direction), [entries, filters, sort, direction]);
  const selected = entries.find((e) => e.pokemon.id === selectedId) ?? null;

  const update = (patch: Partial<PokedexFilters>) => {
    setFilters((f) => ({ ...f, ...patch }));
    setVisible(PAGE_SIZE);
  };
  const clear = () => {
    setFilters(emptyPokedexFilters);
    setVisible(PAGE_SIZE);
  };

  const clearButton = <Button onClick={clear}>Limpar busca e filtros</Button>;

  const active: ActiveFilter[] = [
    ...(filters.query ? [{ key: "query", label: `Nome: ${filters.query}`, remove: () => update({ query: "" }) }] : []),
    ...(filters.originalType ? [{ key: "original", label: `Tipo original: ${typeInfo[filters.originalType].label}`, remove: () => update({ originalType: "" }) }] : []),
    ...(filters.offensiveType ? [{ key: "offensive", label: `Tipo ofensivo: ${typeInfo[filters.offensiveType].label}`, remove: () => update({ offensiveType: "" }) }] : []),
    ...(filters.tier ? [{ key: "tier", label: `Tier: ${tierLabel(filters.tier)}`, remove: () => update({ tier: "" }) }] : []),
    ...(filters.variant ? [{ key: "variant", label: `Variante: ${filters.variant === NORMAL_VARIANT ? "Normal" : filters.variant}`, remove: () => update({ variant: "" }) }] : []),
  ];
  const types = (list: PokedexEntry["offensiveTypes"] | null) =>
    list && list.length > 0 ? <span className="flex flex-wrap gap-1">{list.map((t) => <TypeBadge key={t} type={t} />)}</span> : <span className="text-muted">—</span>;

  return (
    <div className="space-y-6">
      <FilterBar className="sm:grid-cols-2 lg:grid-cols-4">
        <SearchField className="sm:col-span-2 lg:col-span-2" label="Buscar por nome" placeholder="Ex.: Shiny Blaziken" value={filters.query} onChange={(query) => update({ query })} />
        <div className="sm:col-span-2">
          <SortControl
            options={SORTS}
            value={sort}
            direction={direction}
            onChange={(next) => {
              setSort(next);
              setDirection("asc");
              setVisible(PAGE_SIZE);
            }}
            onToggleDirection={() => {
              setDirection((d) => (d === "asc" ? "desc" : "asc"));
              setVisible(PAGE_SIZE);
            }}
          />
        </div>
        <TypeSelect label="Tipo original" value={filters.originalType} onChange={(originalType) => update({ originalType })} />
        <TypeSelect label="Tipo ofensivo das skills" value={filters.offensiveType} onChange={(offensiveType) => update({ offensiveType })} />
        <SelectField label="Tier" value={filters.tier} onChange={(tier) => update({ tier: tier as PokedexFilters["tier"] })}>
          <option value="">Todos os tiers</option>
          {TIER_KEYS.map((key) => (
            <option key={key} value={key}>
              {tierLabel(key)}
            </option>
          ))}
        </SelectField>
        <SelectField label="Variante" value={filters.variant} onChange={(variant) => update({ variant })}>
          <option value="">Todas as variantes</option>
          <option value={NORMAL_VARIANT}>Normal (sem variante)</option>
          {variants.map((v) => (
            <option key={v} value={v}>
              {v}
            </option>
          ))}
        </SelectField>
      </FilterBar>

      <ResultsBar shown={results.length} total={entries.length} noun="Pokémon" active={active} onClear={clear}>
        <Toggle label="Visualização" options={[{ id: "cards", label: "Cards" }, { id: "table", label: "Tabela" }]} value={view} onChange={setView} />
      </ResultsBar>

      {results.length > 0 ? (
        <>
          {view === "cards" ? (
            <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
              {results.slice(0, visible).map((entry) => (
                <PokemonCard key={entry.pokemon.id} entry={entry} onSelect={() => setSelectedId(entry.pokemon.id)} />
              ))}
            </div>
          ) : (
            <DataTable minWidth="min-w-[640px]">
              <thead>
                <tr>
                  <th>Pokémon</th>
                  <th>Nº</th>
                  <th>Tier</th>
                  <th>Tipo original</th>
                  <th>Tipo ofensivo</th>
                </tr>
              </thead>
              <tbody>
                {results.slice(0, visible).map((entry) => (
                  <tr key={entry.pokemon.id}>
                    <td>
                      <button type="button" onClick={() => setSelectedId(entry.pokemon.id)} className="text-left font-semibold hover:text-gold hover:underline">
                        {entry.pokemon.sourceName ?? entry.pokemon.name}
                      </button>
                    </td>
                    <td className="tabular-nums text-muted">{entry.dexNumber ?? "—"}</td>
                    <td className="whitespace-nowrap">{tierLabel(tierKeyOf(entry.pokemon))}</td>
                    <td>{types(entry.originalTypes)}</td>
                    <td>{types(entry.offensiveTypes)}</td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
          )}
          {visible < results.length && (
            <div className="flex flex-col items-center gap-2">
              <p className="text-sm text-muted">
                Mostrando {Math.min(visible, results.length)} de {results.length}
              </p>
              <Button onClick={() => setVisible((v) => v + PAGE_SIZE)}>Mostrar mais</Button>
            </div>
          )}
        </>
      ) : (
        <EmptyState
          icon={SearchX}
          title="Nenhum Pokémon encontrado"
          description="Nada corresponde à busca e aos filtros atuais. Tente outro nome ou remova algum filtro."
          action={clearButton}
        />
      )}

      <Dialog open={selected !== null} onClose={() => setSelectedId(null)} title={selected?.pokemon.sourceName ?? "Detalhes do Pokémon"}>
        {selected && <PokemonDetail entry={selected} drops={dropsIndex} onOpenItem={(id) => dropsNav.open({ kind: "item", id })} />}
      </Dialog>
      {drops && <DropsDialog data={drops} nav={dropsNav} />}
    </div>
  );
}
