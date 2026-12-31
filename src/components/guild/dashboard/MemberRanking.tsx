"use client";

import { ChevronRight, UserSearch } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { MEMBER_STATUS } from "@/config/guildStatus";
import { GUILD_RULES, type Board, type BoardRow } from "@/lib/guild/board";
import { emptyMemberFilters, filterMembers, offlineDays, sortMembers, statusOf } from "@/lib/guild/memberFilters";
import type { Selection } from "../charts/types";
import { MemberFilters } from "./MemberFilters";
import { Avatar, DONATIONS_COLOR, NEW_COLOR, POINTS_COLOR, fmtDay, sameName, signed } from "./shared";
import type { useMemberFilters } from "./useMemberFilters";

/** Colunas da lista em telas largas (o cabeçalho e as linhas usam as mesmas). */
const COLUMNS = "xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_4.5rem_4rem_5rem_7.5rem_1rem]";
type Props = {
  board: Board;
  state: ReturnType<typeof useMemberFilters>;
  /** Recorte vindo de um gráfico. */
  selection: Selection | null;
  onClearSelection: () => void;
  highlightName?: string;
  onSelectMember: (name: string) => void;
};

/** Lista de todos os membros, com filtros combináveis e ordenação. */
export function MemberRanking({ board, state, selection, onClearSelection, highlightName, onSelectMember }: Props) {
  const R = GUILD_RULES;
  const rows = board.rows;
  const { filters, sort, direction } = state;
  const scaleMax = Math.max(R.goal * 1.25, ...rows.map((r) => r.total));
  const ranks = board.sections.map((s) => s.tier);

  const selected = selection ? new Set(selection.names) : null;
  const list = filterMembers(rows, filters).filter((r) => !selected || selected.has(r.name));
  const sorted = sortMembers(list, sort, direction, ranks);
  // Ordenando por cargo, a lista vem separada em seções.
  const groups = sort === "rank" ? (direction === "asc" ? ranks : [...ranks].reverse()) : null;
  // A posição só faz sentido numa classificação da guilda inteira.
  const numbered = sort !== "rank" && sort !== "name" && sort !== "activity" && list.length === rows.length;

  const clearAll = () => {
    state.replace(emptyMemberFilters());
    onClearSelection();
  };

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
                {r.status === "online" ? " · online" : offlineDays(r) !== null ? ` · há ${offlineDays(r)}d offline` : ""}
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
        <p className="text-sm text-muted">Toque em um membro para ver o histórico.</p>
      </div>

      <MemberFilters
        rows={rows}
        ranks={ranks}
        found={list.length}
        filters={filters}
        sort={sort}
        direction={direction}
        selection={selection}
        onChange={state.update}
        onSort={state.setSort}
        onToggleDirection={state.toggleDirection}
        onClearSelection={onClearSelection}
        onClearAll={clearAll}
      />

      <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full" style={{ background: POINTS_COLOR }} /> diárias</span>
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full" style={{ background: DONATIONS_COLOR }} /> doações</span>
        <span className="flex items-center gap-1.5"><span className="h-3 w-0.5 bg-gold" /> meta de {R.goal}</span>
      </p>

      {list.length === 0 ? (
        <EmptyState
          icon={UserSearch}
          title="Nenhum membro com esses filtros"
          description="Remova um dos filtros ativos ou limpe todos para ver a guilda inteira."
          action={
            <Button variant="primary" onClick={clearAll}>
              Limpar todos os filtros
            </Button>
          }
        />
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
          {groups === null ? (
            <ul className={box}>{sorted.map(renderRow)}</ul>
          ) : (
            groups.map((tier) => {
              const members = sorted.filter((r) => r.rank === tier);
              if (members.length === 0) return null;
              return (
                <div key={tier} className="space-y-2">
                  <h4 className="pt-2 text-sm font-semibold text-muted">
                    {tier} <span className="font-normal">({members.length})</span>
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
