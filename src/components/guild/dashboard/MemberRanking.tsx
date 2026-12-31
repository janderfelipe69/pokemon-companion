"use client";

import { useState } from "react";
import { ChevronRight, UserSearch, X } from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";
import { FilterChip } from "@/components/ui/FilterChip";
import { SearchField } from "@/components/ui/SearchField";
import { SelectField } from "@/components/ui/SelectField";
import { MEMBER_STATUS, type MemberStatus } from "@/config/guildStatus";
import { GUILD_RULES, type Board, type BoardRow } from "@/lib/guild/board";
import type { Selection } from "../charts/types";
import { Avatar, DONATIONS_COLOR, NEW_COLOR, POINTS_COLOR, byName, fmtDay, sameName, signed, statusOf, type Filter, type Sort } from "./shared";

/** Colunas da lista em telas largas (o cabeçalho e as linhas usam as mesmas). */
const COLUMNS = "xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_4.5rem_4rem_5rem_7.5rem_1rem]";
/** Ignora maiúsculas, acentos e espaços ("skol" acha "S K O L"). */
const searchKey = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f\s]/g, "").toLowerCase();

type Props = {
  board: Board;
  counts: Record<MemberStatus, number> & { new: number };
  filter: Filter;
  onFilter: (filter: Filter) => void;
  query: string;
  onQuery: (query: string) => void;
  /** Recorte vindo de um gráfico. */
  selection: Selection | null;
  onClearSelection: () => void;
  highlightName?: string;
  onSelectMember: (name: string) => void;
};

/** Lista de todos os membros, com busca, filtro por situação e ordenação. */
export function MemberRanking({ board, counts, filter, onFilter, query, onQuery, selection, onClearSelection, highlightName, onSelectMember }: Props) {
  const R = GUILD_RULES;
  const rows = board.rows;
  const [sort, setSort] = useState<Sort>("alpha");
  const scaleMax = Math.max(R.goal * 1.25, ...rows.map((r) => r.total));

  const q = searchKey(query);
  const selected = selection ? new Set(selection.names) : null;
  const keep = (r: BoardRow) => (filter === "all" ? true : filter === "new" ? r.isNew : statusOf(r) === filter) && searchKey(r.name).includes(q) && (!selected || selected.has(r.name));
  const keys: Record<Exclude<Sort, "alpha">, (r: BoardRow) => number> = { total: (r) => r.total, bank: (r) => r.bank, month: (r) => r.monthTotal };
  const list = rows.filter(keep);
  const sorted = sort === "alpha" ? null : [...list].sort((a, b) => keys[sort](b) - keys[sort](a) || byName(a, b));
  // A posição só faz sentido ordenando a guilda inteira.
  const numbered = sort !== "alpha" && filter === "all" && !q && !selection;

  const filters: { id: Filter; label: string; n: number; color: string }[] = [
    { id: "all", label: "Todos", n: rows.length, color: "#e8ebf3" },
    ...(Object.keys(MEMBER_STATUS) as MemberStatus[]).map((s) => ({ id: s as Filter, label: MEMBER_STATUS[s].label, n: counts[s], color: MEMBER_STATUS[s].color })),
    { id: "new", label: "Novatos", n: counts.new, color: NEW_COLOR },
  ];

  const renderRow = (r: BoardRow, index: number) => {
    const status = MEMBER_STATUS[statusOf(r)];
    const mine = highlightName ? sameName(r.name, highlightName) : false;
    const color = r.isNew ? NEW_COLOR : status.color;
    const bankColor = r.bank > 0 ? "text-teal" : r.bank < 0 ? "text-red-400" : "text-muted";
    return (
      <li key={r.name}>
        <button
          type="button"
          onClick={() => onSelectMember(r.name)}
          aria-label={`Ver o histórico de ${r.name}`}
          className={`group grid w-full grid-cols-1 gap-3 border-l-4 px-3 py-3 text-left transition-colors hover:bg-raised sm:px-4 xl:items-center xl:gap-4 ${COLUMNS} ${mine ? "bg-info/10" : r.isNew ? "bg-violet/10" : ""}`}
          style={{ borderLeftColor: color }}
        >
          <span className="flex min-w-0 items-center gap-3">
            {numbered && <span className="w-6 shrink-0 text-right text-sm font-bold tabular-nums text-muted">{index + 1}</span>}
            <Avatar name={r.name} color={color} />
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-x-2">
                <span className="truncate font-semibold group-hover:text-gold">{r.name}</span>
                {r.maxPoints && <span title={`${R.dailyWeekMax} pontos de diárias`} className="text-gold">★</span>}
                {r.isNew && <span className="rounded-full border border-violet/40 bg-violet/10 px-2 text-[11px] font-semibold text-violet">novo{r.joinedAt ? ` · ${fmtDay(r.joinedAt)}` : ""}</span>}
                {mine && <span className="rounded-full border border-info/40 bg-info/10 px-2 text-[11px] font-semibold text-blue-300">você</span>}
              </span>
              <span className="block text-xs text-muted">
                {r.rank} · Nível {r.level}
                {r.levelDelta ? <span className={r.levelDelta > 0 ? "text-teal" : "text-red-400"}> ({signed(r.levelDelta)})</span> : null}
                {r.daysOffline !== null ? ` · há ${r.daysOffline}d offline` : ""}
              </span>
            </span>
          </span>

          <span className="relative block h-2.5 overflow-hidden rounded-full bg-ink" role="img" aria-label={`${r.points} pontos de diárias e ${r.donations} de doações`}>
            <span className="absolute inset-y-0 left-0 flex" style={{ width: `${Math.min(100, (r.total / scaleMax) * 100)}%` }}>
              <span style={{ width: `${r.total ? (r.points / r.total) * 100 : 0}%`, background: POINTS_COLOR }} />
              <span style={{ width: `${r.total ? (r.donations / r.total) * 100 : 0}%`, background: DONATIONS_COLOR }} />
            </span>
            <span className="absolute inset-y-0 w-0.5 bg-gold" style={{ left: `${(R.goal / scaleMax) * 100}%` }} title={`Meta: ${R.goal}`} />
          </span>

          {/* No celular os três números ficam lado a lado; em tela larga, cada um na sua coluna. */}
          <span className="grid grid-cols-3 gap-2 xl:contents">
            <span className="xl:text-right">
              <span className="block text-[11px] text-muted xl:hidden">Semana</span>
              <b className={`text-lg tabular-nums ${status.text}`}>{r.total}</b>
              <span className="text-xs text-muted">/{R.goal}</span>
            </span>
            <span className="xl:text-right">
              <span className="block text-[11px] text-muted xl:hidden">Banco</span>
              <b className={`text-sm tabular-nums ${bankColor}`}>{signed(r.bank)}</b>
            </span>
            <span className="xl:text-right">
              <span className="block text-[11px] text-muted xl:hidden">Mês</span>
              <b className={`text-sm tabular-nums ${r.monthTotal >= R.monthGoal ? "text-teal" : ""}`}>{r.monthTotal}</b>
              <span className="text-xs text-muted">/{R.monthGoal}</span>
            </span>
          </span>

          <span className={`justify-self-start rounded-full border px-2.5 py-0.5 text-xs font-semibold xl:justify-self-end ${status.badge}`}>{status.label}</span>
          <ChevronRight className="hidden size-4 text-muted xl:block" aria-hidden />
        </button>
      </li>
    );
  };

  const box = "divide-y divide-line overflow-hidden rounded-2xl border border-line bg-panel shadow-card";

  return (
    <section id="ranking-guilda" aria-labelledby="titulo-ranking" className="scroll-mt-20 space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 id="titulo-ranking" className="text-xl font-bold tracking-tight">Todos os membros</h3>
        <p className="text-sm text-muted" aria-live="polite">{list.length} de {rows.length}. Toque em um membro para ver o histórico.</p>
      </div>

      <div className="space-y-4 rounded-2xl border border-line bg-panel p-4 shadow-card">
        <div className="grid gap-3 sm:grid-cols-[1fr_14rem]">
          <SearchField label="Buscar membro" placeholder="Nome do membro" value={query} onChange={onQuery} />
          <SelectField label="Ordenar por" value={sort} onChange={(v) => setSort(v as Sort)}>
            <option value="alpha">Nome (por cargo)</option>
            <option value="total">Pontos da semana</option>
            <option value="bank">Banco</option>
            <option value="month">Pontos do mês</option>
          </SelectField>
        </div>
        <div role="group" aria-label="Filtrar membros" className="flex flex-wrap gap-2">
          {filters.map((f) => (
            <FilterChip key={f.id} pressed={filter === f.id} onClick={() => onFilter(f.id)} dot={f.color} count={f.n}>
              {f.label}
            </FilterChip>
          ))}
        </div>
        <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
          <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full" style={{ background: POINTS_COLOR }} /> diárias</span>
          <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full" style={{ background: DONATIONS_COLOR }} /> doações</span>
          <span className="flex items-center gap-1.5"><span className="h-3 w-0.5 bg-gold" /> meta de {R.goal}</span>
        </p>
      </div>

      {selection && (
        <button type="button" onClick={onClearSelection} className="inline-flex min-h-9 max-w-full items-center gap-2 rounded-full border border-gold bg-gold/15 px-3.5 py-1.5 text-left text-sm font-medium text-gold">
          <span className="min-w-0">Do gráfico: {selection.label}</span>
          <X className="size-4 shrink-0" aria-label="Remover filtro do gráfico" />
        </button>
      )}

      {list.length === 0 ? (
        <EmptyState icon={UserSearch} title="Ninguém encontrado" description="Tente outro nome ou escolha outra situação." />
      ) : (
        <>
          <div aria-hidden className={`hidden gap-4 px-4 pl-5 text-xs font-semibold text-muted xl:grid ${COLUMNS}`}>
            <span>Membro</span>
            <span>Diárias e doações</span>
            <span className="text-right">Semana</span>
            <span className="text-right">Banco</span>
            <span className="text-right">Mês</span>
            <span className="text-right">Situação</span>
          </div>
          {sorted ? (
            <ul className={box}>{sorted.map(renderRow)}</ul>
          ) : (
            board.sections.map((section) => {
              const members = section.members.filter(keep);
              if (members.length === 0) return null;
              return (
                <div key={section.tier} className="space-y-2">
                  <h4 className="pt-2 text-sm font-semibold text-muted">
                    {section.tier} <span className="font-normal">({members.length})</span>
                  </h4>
                  <ul className={box}>{members.map(renderRow)}</ul>
                </div>
              );
            })
          )}
        </>
      )}
    </section>
  );
}
