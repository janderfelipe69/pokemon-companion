"use client";

import { useId, useState } from "react";
import { ArrowDownWideNarrow, ArrowUpNarrowWide, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { fieldClass, fieldLabelClass } from "@/components/ui/field";
import { FilterChip } from "@/components/ui/FilterChip";
import { SearchField } from "@/components/ui/SearchField";
import { SelectField } from "@/components/ui/SelectField";
import { MEMBER_STATUS, type MemberStatus } from "@/config/guildStatus";
import type { BoardRow } from "@/lib/guild/board";
import { RANGE_KEYS, emptyMemberFilters, parseLimit, statusOf, type Direction, type MemberFilters as Filters, type RangeKey, type SortKey } from "@/lib/guild/memberFilters";
import type { Selection } from "../charts/types";
import { NEW_COLOR } from "./shared";

const RANGE_LABELS: Record<RangeKey, string> = {
  points: "Pontos na semana",
  bank: "Saldo do banco",
  level: "Nível",
  offline: "Dias offline",
  month: "Pontos no mês",
};

const SORTS: { id: SortKey; label: string; asc: string; desc: string }[] = [
  { id: "rank", label: "Cargo", asc: "Líder primeiro", desc: "Membros primeiro" },
  { id: "name", label: "Nome", asc: "A → Z", desc: "Z → A" },
  { id: "points", label: "Pontos da semana", asc: "Menor primeiro", desc: "Maior primeiro" },
  { id: "month", label: "Pontos do mês", asc: "Menor primeiro", desc: "Maior primeiro" },
  { id: "bank", label: "Banco", asc: "Menor primeiro", desc: "Maior primeiro" },
  { id: "level", label: "Nível", asc: "Menor primeiro", desc: "Maior primeiro" },
  { id: "activity", label: "Atividade", asc: "Mais ativos primeiro", desc: "Menos ativos primeiro" },
];

const toggle = <T,>(list: T[], item: T) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);

type Props = {
  rows: BoardRow[];
  ranks: string[];
  found: number;
  filters: Filters;
  sort: SortKey;
  direction: Direction;
  selection: Selection | null;
  onChange: (patch: Partial<Filters>) => void;
  onSort: (sort: SortKey) => void;
  onToggleDirection: () => void;
  onClearSelection: () => void;
  onClearAll: () => void;
};

export function MemberFilters({ rows, ranks, found, filters, sort, direction, selection, onChange, onSort, onToggleDirection, onClearSelection, onClearAll }: Props) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const sortInfo = SORTS.find((s) => s.id === sort)!;
  const DirectionIcon = direction === "asc" ? ArrowUpNarrowWide : ArrowDownWideNarrow;

  const setRange = (key: RangeKey, side: "min" | "max", value: string) => onChange({ ranges: { ...filters.ranges, [key]: { ...filters.ranges[key], [side]: value } } });

  /** Cada filtro ligado, com o que fazer para tirar só ele. */
  const active: { key: string; label: string; remove: () => void }[] = [
    ...(filters.query.trim() ? [{ key: "query", label: `Nome: ${filters.query.trim()}`, remove: () => onChange({ query: "" }) }] : []),
    ...filters.statuses.map((s) => ({ key: `status-${s}`, label: MEMBER_STATUS[s]?.label ?? s, remove: () => onChange({ statuses: filters.statuses.filter((x) => x !== s) }) })),
    ...(filters.newOnly ? [{ key: "new", label: "Novatos", remove: () => onChange({ newOnly: false }) }] : []),
    ...filters.ranks.map((r) => ({ key: `rank-${r}`, label: `Cargo: ${r}`, remove: () => onChange({ ranks: filters.ranks.filter((x) => x !== r) }) })),
    ...RANGE_KEYS.flatMap((key) => {
      const min = parseLimit(filters.ranges[key].min);
      const max = parseLimit(filters.ranges[key].max);
      if (min === null && max === null) return [];
      const text = min !== null && max !== null ? `${min} a ${max}` : min !== null ? `a partir de ${min}` : `até ${max}`;
      return [{ key: `range-${key}`, label: `${RANGE_LABELS[key]}: ${text}`, remove: () => onChange({ ranges: { ...filters.ranges, [key]: emptyMemberFilters().ranges[key] } }) }];
    }),
    ...(selection ? [{ key: "chart", label: `Do gráfico: ${selection.label}`, remove: onClearSelection }] : []),
  ];
  const advanced = active.filter((a) => a.key.startsWith("rank-") || a.key.startsWith("range-")).length;

  return (
    <div className="space-y-3 rounded-2xl border border-line bg-panel p-4 shadow-card">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_13rem_13rem]">
        <SearchField className="sm:col-span-2 lg:col-span-1" label="Buscar por nome" placeholder="Nome do membro" value={filters.query} onChange={(query) => onChange({ query })} />
        <SelectField label="Ordenar por" value={sort} onChange={(v) => onSort(v as SortKey)}>
          {SORTS.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </SelectField>
        <div>
          <span className={fieldLabelClass} aria-hidden>
            Sentido
          </span>
          <Button className="min-h-11 w-full" onClick={onToggleDirection} title="Inverter a ordem">
            <DirectionIcon className="size-4" aria-hidden /> {direction === "asc" ? sortInfo.asc : sortInfo.desc}
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div role="group" aria-label="Situação" className="contents">
          {(Object.keys(MEMBER_STATUS) as MemberStatus[]).map((s) => (
            <FilterChip key={s} pressed={filters.statuses.includes(s)} onClick={() => onChange({ statuses: toggle(filters.statuses, s) })} dot={MEMBER_STATUS[s].color} count={rows.filter((r) => statusOf(r) === s).length}>
              {MEMBER_STATUS[s].label}
            </FilterChip>
          ))}
          <FilterChip pressed={filters.newOnly} onClick={() => onChange({ newOnly: !filters.newOnly })} dot={NEW_COLOR} count={rows.filter((r) => r.isNew).length}>
            Novatos
          </FilterChip>
        </div>
        <Button size="sm" aria-expanded={open} aria-controls={panelId} onClick={() => setOpen((v) => !v)}>
          <SlidersHorizontal className="size-4" aria-hidden /> {open ? "Menos filtros" : "Mais filtros"}
          {advanced > 0 && <span className="rounded-full bg-gold px-1.5 text-xs text-ink">{advanced}</span>}
        </Button>
      </div>

      <div id={panelId} hidden={!open} className="space-y-4 rounded-xl border border-line bg-sunken/60 p-3 sm:p-4">
        <fieldset>
          <legend className={fieldLabelClass}>Cargo</legend>
          <div className="flex flex-wrap gap-2">
            {ranks.map((rank) => (
              <FilterChip key={rank} pressed={filters.ranks.includes(rank)} onClick={() => onChange({ ranks: toggle(filters.ranks, rank) })} count={rows.filter((r) => r.rank === rank).length}>
                {rank}
              </FilterChip>
            ))}
          </div>
        </fieldset>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {RANGE_KEYS.map((key) => {
            const min = parseLimit(filters.ranges[key].min);
            const max = parseLimit(filters.ranges[key].max);
            return (
              <fieldset key={key} className="min-w-0">
                <legend className={fieldLabelClass}>{RANGE_LABELS[key]}</legend>
                <div className="flex items-center gap-2">
                  {(["min", "max"] as const).map((side) => (
                    <input
                      key={side}
                      // Banco pode ser negativo, e o teclado numérico do celular nem sempre tem o "-".
                      inputMode={key === "bank" ? "text" : "numeric"}
                      value={filters.ranges[key][side]}
                      onChange={(e) => setRange(key, side, e.target.value)}
                      placeholder={side === "min" ? "mínimo" : "máximo"}
                      aria-label={`${RANGE_LABELS[key]}: ${side === "min" ? "mínimo" : "máximo"}`}
                      className={`${fieldClass} min-w-0`}
                    />
                  ))}
                </div>
                {min !== null && max !== null && min > max && <p className="mt-1 text-xs text-red-400">O mínimo está maior que o máximo.</p>}
              </fieldset>
            );
          })}
        </div>
        <p className="text-xs text-muted">Dias offline são contados até o momento da exportação. Quem estava online conta como 0.</p>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
        <p className="mr-1 text-sm" role="status">
          <b className="tabular-nums">{found}</b> de {rows.length} {found === 1 ? "membro encontrado" : "membros encontrados"}
        </p>
        {active.map((a) => (
          <button key={a.key} type="button" onClick={a.remove} aria-label={`Remover filtro ${a.label}`} className="inline-flex min-h-8 max-w-full items-center gap-1.5 rounded-full border border-gold/60 bg-gold/10 px-3 py-1 text-left text-xs font-medium text-gold hover:bg-gold/20">
            <span className="min-w-0 break-words">{a.label}</span>
            <X className="size-3.5 shrink-0" aria-hidden />
          </button>
        ))}
        {active.length > 0 && (
          <Button variant="ghost" size="sm" onClick={onClearAll}>
            Limpar tudo
          </Button>
        )}
      </div>
    </div>
  );
}
