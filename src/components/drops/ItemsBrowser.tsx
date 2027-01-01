"use client";

import { useMemo, useState } from "react";
import { Package, SearchX } from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";
import { FilterChip } from "@/components/ui/FilterChip";
import { ResultsBar } from "@/components/ui/ResultsBar";
import { SearchField } from "@/components/ui/SearchField";
import { SortControl, type Direction } from "@/components/ui/SortControl";
import { ItemImage } from "@/components/talents/ItemImage";
import { normalizeText } from "@/lib/talents/items";
import { indexDrops, type DropsClientData } from "@/lib/drops/types";

type Filter = "all" | "with" | "without";

const SORTS = [
  { id: "list", label: "Ordem da lista" },
  { id: "name", label: "Nome" },
  { id: "count", label: "Quantos Pokémon dropam" },
] as const;
type ItemSort = (typeof SORTS)[number]["id"];

/** Todos os itens, com busca por nome e filtro "com / sem Pokémon que dropa". Clicar abre quem dropa. */
export function ItemsBrowser({ data, onOpenItem }: { data: DropsClientData; onOpenItem: (itemId: number) => void }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<ItemSort>("list");
  const [direction, setDirection] = useState<Direction>("asc");

  const index = useMemo(() => indexDrops(data), [data]);
  const countOf = (itemId: number) => new Set((index.byItem.get(itemId) ?? []).map((r) => r.pokemonId)).size;

  const withCount = data.items.filter((i) => countOf(i.id) > 0).length;
  const visible = useMemo(() => {
    const q = normalizeText(query);
    return data.items.filter((i) => {
      if (q && !normalizeText(i.name).includes(q)) return false;
      const n = new Set((index.byItem.get(i.id) ?? []).map((r) => r.pokemonId)).size;
      return filter === "all" || (filter === "with" ? n > 0 : n === 0);
    });
  }, [data.items, index, query, filter]);

  const sorted =
    sort === "list" ? [...visible] : [...visible].sort((a, b) => (sort === "count" ? countOf(a.id) - countOf(b.id) : 0) || a.name.localeCompare(b.name, "pt-BR", { numeric: true }));
  if (direction === "desc") sorted.reverse();

  const chip = (key: Filter, label: string, count: number) => (
    <FilterChip pressed={filter === key} onClick={() => setFilter(key)} count={count}>
      {label}
    </FilterChip>
  );

  if (data.items.length === 0) return <EmptyState icon={Package} title="Ainda não há itens cadastrados" description="Quando os itens forem cadastrados, eles aparecem aqui." />;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <SearchField className="min-w-56 flex-1 sm:max-w-md" label="Buscar item pelo nome" placeholder="Ex.: earth ball" value={query} onChange={setQuery} />
        <div className="flex flex-wrap gap-2">
          {chip("all", "Todos", data.items.length)}
          {chip("with", "Com Pokémon", withCount)}
          {chip("without", "Sem Pokémon", data.items.length - withCount)}
        </div>
      </div>

      <div className="max-w-md">
        <SortControl options={SORTS} value={sort} direction={direction} onChange={(next) => { setSort(next); setDirection(next === "count" ? "desc" : "asc"); }} onToggleDirection={() => setDirection((d) => (d === "asc" ? "desc" : "asc"))} />
      </div>
      <ResultsBar shown={visible.length} total={data.items.length} noun="itens">
        <span className="text-sm text-muted">Toque num item para ver quais Pokémon dropam</span>
      </ResultsBar>

      {visible.length > 0 ? (
        <ul className="grid grid-cols-3 gap-2.5 sm:grid-cols-5 lg:grid-cols-7">
          {sorted.map((item) => {
            const n = countOf(item.id);
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => onOpenItem(item.id)}
                  className="flex h-full w-full flex-col items-center gap-1.5 rounded-2xl border border-line bg-panel p-2.5 text-center shadow-card transition-colors hover:border-gold/50 hover:bg-raised"
                >
                  <ItemImage path={item.imagePath} name={item.name} className="size-14" />
                  <span className="line-clamp-2 w-full break-words text-xs font-medium leading-tight">{item.name}</span>
                  <span className={`text-[10px] ${n === 0 ? "text-amber-300" : "text-muted"}`}>{n === 0 ? "sem Pokémon" : `${n} ${n === 1 ? "Pokémon" : "Pokémon"}`}</span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState icon={SearchX} title="Nenhum item encontrado" description="Tente outro nome ou troque o filtro." />
      )}
    </div>
  );
}
