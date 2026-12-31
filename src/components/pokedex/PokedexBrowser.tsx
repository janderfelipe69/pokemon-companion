"use client";

import { useMemo, useState } from "react";
import { SearchX } from "lucide-react";
import { DropsDialog } from "@/components/drops/DropsDialog";
import { useDropsNav } from "@/components/drops/useDropsNav";
import { Dialog } from "@/components/ui/Dialog";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { FilterBar } from "@/components/ui/FilterBar";
import { SearchField } from "@/components/ui/SearchField";
import { SelectField } from "@/components/ui/SelectField";
import { tierLabel } from "@/config/tiers";
import {
  emptyPokedexFilters, filterEntries, hasPokedexFilters, NORMAL_VARIANT, variantOptions, type PokedexFilters,
} from "@/lib/pokedexFilters";
import { indexDrops, type DropsClientData } from "@/lib/drops/types";
import { TIER_KEYS } from "@/lib/tierFilters";
import type { PokedexEntry } from "@/types/pokedex";
import { PokemonCard } from "./PokemonCard";
import { PokemonDetail } from "./PokemonDetail";
import { TypeSelect } from "./TypeSelect";

const PAGE_SIZE = 48;

export function PokedexBrowser({ entries, drops }: { entries: PokedexEntry[]; drops?: DropsClientData }) {
  const [filters, setFilters] = useState<PokedexFilters>(emptyPokedexFilters);
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const dropsNav = useDropsNav();
  const dropsIndex = useMemo(() => (drops ? indexDrops(drops) : undefined), [drops]);

  const variants = useMemo(() => variantOptions(entries), [entries]);
  const results = useMemo(() => filterEntries(entries, filters), [entries, filters]);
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

  return (
    <div className="space-y-6">
      <FilterBar className="sm:grid-cols-2 lg:grid-cols-4">
        <SearchField className="sm:col-span-2 lg:col-span-4" label="Buscar por nome" placeholder="Ex.: Shiny Blaziken" value={filters.query} onChange={(query) => update({ query })} />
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

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted" aria-live="polite">
          {results.length} de {entries.length} Pokémon
        </p>
        {hasPokedexFilters(filters) && results.length > 0 && clearButton}
      </div>

      {results.length > 0 ? (
        <>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
            {results.slice(0, visible).map((entry) => (
              <PokemonCard key={entry.pokemon.id} entry={entry} onSelect={() => setSelectedId(entry.pokemon.id)} />
            ))}
          </div>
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
