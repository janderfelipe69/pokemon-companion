"use client";

import { useEffect, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, Columns3, Download, PiggyBank, UserSearch, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { DataTable } from "@/components/ui/DataTable";
import { EmptyState } from "@/components/ui/EmptyState";
import { FilterChip } from "@/components/ui/FilterChip";
import { Notice } from "@/components/ui/Notice";
import { SearchField } from "@/components/ui/SearchField";
import { SelectField } from "@/components/ui/SelectField";
import { MEMBER_STATUS, type MemberStatus } from "@/config/guildStatus";
import { buildCsv, sortBankRows, type BankSortKey } from "@/lib/guild/bankView";
import { GUILD_RULES, type Board, type BoardRow } from "@/lib/guild/board";
import { emptyMemberFilters, filterMembers, statusOf, type Direction } from "@/lib/guild/memberFilters";

const fmtDay = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
const signed = (n: number) => (n > 0 ? `+${n}` : String(n));
const tone = (n: number) => (n > 0 ? "text-teal" : n < 0 ? "text-red-400" : "text-muted");
const pill = (n: number) => (n > 0 ? "bg-teal/15 text-teal" : n < 0 ? "bg-danger/15 text-red-400" : "bg-raised text-muted");

type Balance = "all" | "positive" | "zero" | "negative";
const BALANCE_RANGE: Record<Balance, { min: string; max: string }> = {
  all: { min: "", max: "" },
  positive: { min: "1", max: "" },
  zero: { min: "0", max: "0" },
  negative: { min: "", max: "-1" },
};

const COLUMNS = [
  { id: "weeks", label: "Semanas fechadas" },
  { id: "points", label: "Diárias" },
  { id: "donations", label: "Doações" },
  { id: "week", label: "Semana atual" },
  { id: "month", label: "Mês" },
  { id: "status", label: "Situação" },
] as const;
type Column = (typeof COLUMNS)[number]["id"];
const COLUMNS_KEY = "pokemon-companion:banco-colunas";

function Stat({ label, value, detail, className = "" }: { label: string; value: ReactNode; detail: string; className?: string }) {
  return (
    <div className="rounded-xl border border-line bg-sunken px-3.5 py-3">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className={`mt-1 text-2xl font-bold tabular-nums ${className}`}>{value}</dd>
      <dd className="text-xs text-muted">{detail}</dd>
    </div>
  );
}

/** Saldo em barra: negativo para a esquerda, positivo para a direita. */
function BalanceBar({ value, limit }: { value: number; limit: number }) {
  return (
    <span aria-hidden className="relative mt-1 block h-1.5 w-full min-w-16 rounded-full bg-ink">
      <span className="absolute inset-y-0 left-1/2 w-px bg-line-strong" />
      <span className={`absolute inset-y-0 rounded-full ${value >= 0 ? "left-1/2 bg-teal" : "right-1/2 bg-danger"}`} style={{ width: `${(Math.abs(value) / limit) * 50}%` }} />
    </span>
  );
}

function NewBadge({ row }: { row: BoardRow }) {
  if (!row.isNew) return null;
  const joined = row.joinedAt;
  return (
    <span className="rounded-full border border-violet/50 bg-violet/15 px-2 py-0.5 text-[11px] font-semibold text-violet" title={joined ? `Entrou em ${fmtDay(joined)}/${joined.slice(0, 4)}` : "Entrou há pouco"}>
      novo{joined ? ` · ${fmtDay(joined)}` : ""}
    </span>
  );
}

const StatusBadge = ({ row }: { row: BoardRow }) => {
  const status = MEMBER_STATUS[statusOf(row)];
  return <span className={`inline-flex whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold ${status.badge}`}>{status.label}</span>;
};

/**
 * Visão do administrador: como está cada membro no mês (banco, semanas fechadas e semana em curso).
 * Usa o mesmo cálculo da imagem, então os números sempre batem.
 */
export function GuildBankPanel({ board, onSelectMember }: { board: Board; onSelectMember: (name: string) => void }) {
  const [query, setQuery] = useState("");
  const [statuses, setStatuses] = useState<MemberStatus[]>([]);
  const [newOnly, setNewOnly] = useState(false);
  const [balance, setBalance] = useState<Balance>("all");
  const [sort, setSort] = useState<BankSortKey>("status");
  const [direction, setDirection] = useState<Direction>("asc");
  const [hidden, setHidden] = useState<Column[]>([]);
  const [showColumns, setShowColumns] = useState(false);

  useEffect(() => {
    try {
      const saved: unknown = JSON.parse(window.localStorage.getItem(COLUMNS_KEY) ?? "[]");
      if (Array.isArray(saved)) setHidden(COLUMNS.map((c) => c.id).filter((id) => saved.includes(id)));
    } catch {
      // sem armazenamento: todas as colunas aparecem
    }
  }, []);

  const toggleColumn = (id: Column) => {
    const next = hidden.includes(id) ? hidden.filter((c) => c !== id) : [...hidden, id];
    setHidden(next);
    try {
      window.localStorage.setItem(COLUMNS_KEY, JSON.stringify(next));
    } catch {
      // a escolha só não é lembrada
    }
  };

  const bank = board.bank;
  if (!bank) return null;

  const all = board.rows;
  const show = (id: Column) => !hidden.includes(id);
  const weeks = show("weeks") ? bank.closedWeeks : [];
  const entryOf = (name: string, start: string) => bank.byMember.get(name)?.weeks.find((w) => w.start === start);

  const filters = { ...emptyMemberFilters(), query, statuses, newOnly };
  filters.ranges.bank = BALANCE_RANGE[balance];
  // Se a coluna usada na ordem sumiu (outra exportação), volta à ordem padrão.
  const activeSort: BankSortKey = sort.startsWith("w:") && !bank.closedWeeks.some((w) => `w:${w.start}` === sort) ? "status" : sort;
  const rows = sortBankRows(filterMembers(all, filters), activeSort, direction, (name, start) => entryOf(name, start)?.delta);
  const filtered = query.trim() !== "" || statuses.length > 0 || newOnly || balance !== "all";

  const clear = () => {
    setQuery("");
    setStatuses([]);
    setNewOnly(false);
    setBalance("all");
  };

  const sortBy = (key: BankSortKey) => {
    if (key === activeSort) setDirection(direction === "asc" ? "desc" : "asc");
    else {
      setSort(key);
      setDirection(key === "name" || key === "status" ? "asc" : "desc");
    }
  };

  const positive = all.filter((r) => r.bank > 0);
  const negative = all.filter((r) => r.bank < 0);
  const sum = (list: BoardRow[], value: (r: BoardRow) => number) => list.reduce((a, r) => a + value(r), 0);
  const limit = Math.max(1, ...all.map((r) => Math.abs(r.bank)));
  const count = (s: MemberStatus) => all.filter((r) => statusOf(r) === s).length;

  /** Baixa exatamente o que está na tela: mesmas pessoas, mesma ordem e mesmas colunas. */
  const exportCsv = () => {
    const header = [
      "Membro",
      "Cargo",
      "Novato",
      ...weeks.flatMap((w) => [`Semana ${fmtDay(w.start)} pontos`, `Semana ${fmtDay(w.start)} saldo`]),
      "Banco",
      ...(show("points") ? ["Diárias (semana atual)"] : []),
      ...(show("donations") ? ["Doações (semana atual)"] : []),
      ...(show("week") ? ["Semana atual"] : []),
      ...(show("month") ? ["Mês"] : []),
      ...(show("status") ? ["Situação"] : []),
    ];
    const lines = rows.map((r) => [
      r.name,
      r.rank,
      r.isNew ? "sim" : "não",
      ...weeks.flatMap((w) => {
        const entry = entryOf(r.name, w.start);
        return [entry?.total ?? null, entry?.delta ?? null];
      }),
      r.bank,
      ...(show("points") ? [r.points] : []),
      ...(show("donations") ? [r.donations] : []),
      ...(show("week") ? [r.total] : []),
      ...(show("month") ? [r.monthTotal] : []),
      ...(show("status") ? [MEMBER_STATUS[statusOf(r)].label] : []),
    ]);
    const url = URL.createObjectURL(new Blob([buildCsv([header, ...lines])], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `banco-de-pontos-${bank.month}-ate-${board.exportedAt.slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const Th = ({ id, children, className = "", title }: { id: BankSortKey; children: ReactNode; className?: string; title?: string }) => {
    const active = activeSort === id;
    const Arrow = direction === "asc" ? ArrowUp : ArrowDown;
    return (
      <th aria-sort={active ? (direction === "asc" ? "ascending" : "descending") : "none"} className={className} title={title}>
        <button type="button" onClick={() => sortBy(id)} className={`inline-flex items-center gap-1 font-semibold hover:text-gold ${active ? "text-gold" : ""}`}>
          {children}
          {active && <Arrow className="size-3" aria-hidden />}
        </button>
      </th>
    );
  };

  const name = (r: BoardRow) => (
    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
      <button type="button" onClick={() => onSelectMember(r.name)} aria-label={`Abrir o histórico de ${r.name}`} className={`text-left font-semibold hover:text-gold hover:underline ${r.isNew ? "text-violet" : ""}`}>
        {r.name}
      </button>
      <NewBadge row={r} />
    </span>
  );

  const divider = "border-l border-line-strong/60";

  return (
    <Card className="space-y-4">
      <div>
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <PiggyBank className="size-5 text-teal" aria-hidden /> Banco de pontos de {bank.monthLabel}
        </h2>
        <p className="mt-1 text-sm text-muted">
          O que passa de {GUILD_RULES.goal} na semana vai pro banco e cobre semanas abaixo da meta. O banco zera todo mês. Semana em curso: {fmtDay(bank.currentWeek.start)} a {fmtDay(bank.currentWeek.end)} (ainda não entra no banco).
        </p>
      </div>

      <dl className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        <Stat label="Saldo da guilda" value={signed(board.totals.bank)} className={tone(board.totals.bank)} detail={`${bank.closedWeeks.length} ${bank.closedWeeks.length === 1 ? "semana fechada" : "semanas fechadas"} no mês`} />
        <Stat label="Com saldo positivo" value={positive.length} className="text-teal" detail={`somam ${signed(sum(positive, (r) => r.bank))}`} />
        <Stat label="Com saldo negativo" value={negative.length} className={negative.length ? "text-red-400" : ""} detail={`somam ${sum(negative, (r) => r.bank)}; zerados: ${all.length - positive.length - negative.length}`} />
        <Stat label="Pontos na semana atual" value={board.totals.guild} detail={`diárias ${board.totals.points}, doações ${board.totals.donations}`} />
      </dl>

      {(bank.closedWeeks.some((w) => w.incomplete) || bank.missingWeeks.length > 0) && (
        <Notice tone="warning">
          <ul className="space-y-1">
            {bank.closedWeeks
              .filter((w) => w.incomplete)
              .map((w) => (
                <li key={w.start}>
                  Semana de {fmtDay(w.start)}: a última exportação foi antes do domingo ({w.lastExportedAt}). Os pontos do fim da semana podem ter ficado de fora.
                </li>
              ))}
            {bank.missingWeeks.map((start) => (
              <li key={start}>Semana de {fmtDay(start)}: nenhuma exportação na pasta. Ninguém ganhou nem perdeu banco nela.</li>
            ))}
          </ul>
        </Notice>
      )}

      <div className="space-y-3 rounded-xl border border-line bg-sunken/60 p-3">
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_12rem_14rem]">
          <SearchField label="Buscar no banco" placeholder="Nome do membro" value={query} onChange={setQuery} />
          <SelectField label="Saldo" value={balance} onChange={(v) => setBalance(v as Balance)}>
            <option value="all">Todos</option>
            <option value="positive">Positivo</option>
            <option value="zero">Zerado</option>
            <option value="negative">Negativo</option>
          </SelectField>
          <SelectField
            label="Ordenar o banco por"
            value={`${activeSort}|${direction}`}
            onChange={(v) => {
              const [key, dir] = v.split("|") as [BankSortKey, Direction];
              setSort(key);
              setDirection(dir);
            }}
          >
            {[
              ["status|asc", "Situação (risco primeiro)"],
              ["status|desc", "Situação (meta batida primeiro)"],
              ["name|asc", "Nome: A → Z"],
              ["name|desc", "Nome: Z → A"],
              ["bank|desc", "Banco: maior primeiro"],
              ["bank|asc", "Banco: menor primeiro"],
              ["week|desc", "Semana atual: maior primeiro"],
              ["week|asc", "Semana atual: menor primeiro"],
              ["month|desc", "Mês: maior primeiro"],
              ["month|asc", "Mês: menor primeiro"],
              ["points|desc", "Diárias: maior primeiro"],
              ["points|asc", "Diárias: menor primeiro"],
              ["donations|desc", "Doações: maior primeiro"],
              ["donations|asc", "Doações: menor primeiro"],
              ...bank.closedWeeks.flatMap((w) => [
                [`w:${w.start}|desc`, `Saldo de ${fmtDay(w.start)}: maior primeiro`],
                [`w:${w.start}|asc`, `Saldo de ${fmtDay(w.start)}: menor primeiro`],
              ]),
            ].map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </SelectField>
        </div>
        <div role="group" aria-label="Filtrar o banco por situação" className="flex flex-wrap gap-2">
          {(Object.keys(MEMBER_STATUS) as MemberStatus[]).map((s) => (
            <FilterChip key={s} pressed={statuses.includes(s)} onClick={() => setStatuses(statuses.includes(s) ? statuses.filter((x) => x !== s) : [...statuses, s])} dot={MEMBER_STATUS[s].color} count={count(s)}>
              {MEMBER_STATUS[s].label}
            </FilterChip>
          ))}
          <FilterChip pressed={newOnly} onClick={() => setNewOnly(!newOnly)} dot="#a78bfa" count={all.filter((r) => r.isNew).length}>
            Novatos
          </FilterChip>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <p className="mr-auto text-sm" role="status">
            <b className="tabular-nums">{rows.length}</b> de {all.length} membros
          </p>
          {filtered && (
            <Button variant="ghost" size="sm" onClick={clear}>
              <X className="size-4" aria-hidden /> Limpar filtros
            </Button>
          )}
          <Button size="sm" aria-expanded={showColumns} onClick={() => setShowColumns((v) => !v)}>
            <Columns3 className="size-4" aria-hidden /> Colunas{hidden.length > 0 ? ` (${hidden.length} ocultas)` : ""}
          </Button>
          <Button size="sm" onClick={exportCsv} disabled={rows.length === 0}>
            <Download className="size-4" aria-hidden /> Exportar CSV
          </Button>
        </div>
        {showColumns && (
          <fieldset className="flex flex-wrap gap-x-5 gap-y-1 border-t border-line pt-2">
            <legend className="sr-only">Colunas mostradas</legend>
            {COLUMNS.map((c) => (
              <label key={c.id} className="flex min-h-9 cursor-pointer items-center gap-2 text-sm">
                <input type="checkbox" checked={show(c.id)} onChange={() => toggleColumn(c.id)} className="size-4 accent-[#f2b84b]" />
                {c.label}
              </label>
            ))}
          </fieldset>
        )}
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={UserSearch}
          title="Nenhum membro no banco com esses filtros"
          description="Mude a busca, o saldo ou a situação."
          action={
            <Button variant="primary" onClick={clear}>
              Limpar filtros
            </Button>
          }
        />
      ) : (
        <>
          {/* Computador e tablet: tabela. */}
          <div className="hidden md:block">
            <DataTable maxHeight="max-h-[70vh]">
              <thead>
                <tr>
                  <Th id="name">Membro</Th>
                  {weeks.map((w) => (
                    <Th key={w.start} id={`w:${w.start}`} className={`text-center ${divider}`} title={`Semana de ${fmtDay(w.start)} a ${fmtDay(w.end)}`}>
                      {fmtDay(w.start)} a {fmtDay(w.end)}
                    </Th>
                  ))}
                  <Th id="bank" className={`text-right ${divider}`}>Banco</Th>
                  {show("points") && <Th id="points" className={`text-right ${divider}`}>Diárias</Th>}
                  {show("donations") && <Th id="donations" className="text-right">Doações</Th>}
                  {show("week") && <Th id="week" className="text-right">Semana atual</Th>}
                  {show("month") && <Th id="month" className={`text-right ${divider}`}>Mês</Th>}
                  {show("status") && <Th id="status">Situação</Th>}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.name} data-member={r.name}>
                    <td className={r.isNew ? "border-l-2 border-l-violet" : ""}>
                      {name(r)}
                      <span className="block text-xs text-muted">{r.rank}</span>
                    </td>
                    {weeks.map((w) => {
                      const entry = entryOf(r.name, w.start);
                      return (
                        <td key={w.start} data-col="week-closed" className={`text-center tabular-nums ${divider}`} title={entry ? undefined : "Não estava na guilda"}>
                          {entry ? (
                            <>
                              <span data-delta className={`inline-block min-w-12 rounded-md px-1.5 py-0.5 font-semibold ${pill(entry.delta)}`}>{signed(entry.delta)}</span>
                              <span className="mt-0.5 block text-[11px] text-muted">{entry.total} pts</span>
                            </>
                          ) : (
                            <span data-delta className="text-muted">–</span>
                          )}
                        </td>
                      );
                    })}
                    <td data-col="bank" className={`text-right tabular-nums ${divider}`}>
                      <b className={`text-base ${tone(r.bank)}`}>{signed(r.bank)}</b>
                      <BalanceBar value={r.bank} limit={limit} />
                    </td>
                    {show("points") && <td data-col="points" className={`text-right tabular-nums text-muted ${divider}`}>{r.points}</td>}
                    {show("donations") && <td data-col="donations" className="text-right tabular-nums text-muted">{r.donations}</td>}
                    {show("week") && (
                      <td data-col="week" className="whitespace-nowrap text-right tabular-nums">
                        <b>{r.total}</b>/{GUILD_RULES.goal}
                      </td>
                    )}
                    {show("month") && (
                      <td data-col="month" className={`whitespace-nowrap text-right tabular-nums ${divider} ${r.monthTotal >= GUILD_RULES.monthGoal ? "text-teal" : ""}`}>
                        <b>{r.monthTotal}</b>/{GUILD_RULES.monthGoal}
                      </td>
                    )}
                    {show("status") && (
                      <td data-col="status">
                        <StatusBadge row={r} />
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td className="font-semibold">Soma ({rows.length})</td>
                  {weeks.map((w) => {
                    const entries = rows.map((r) => entryOf(r.name, w.start)).filter((e) => !!e);
                    const delta = entries.reduce((a, e) => a + e.delta, 0);
                    return (
                      <td key={w.start} className={`text-center tabular-nums ${divider}`}>
                        <b className={tone(delta)}>{signed(delta)}</b>
                        <span className="block text-[11px] text-muted">{entries.reduce((a, e) => a + e.total, 0)} pts</span>
                      </td>
                    );
                  })}
                  <td className={`text-right font-bold tabular-nums ${divider} ${tone(sum(rows, (r) => r.bank))}`}>{signed(sum(rows, (r) => r.bank))}</td>
                  {show("points") && <td className={`text-right font-semibold tabular-nums ${divider}`}>{sum(rows, (r) => r.points)}</td>}
                  {show("donations") && <td className="text-right font-semibold tabular-nums">{sum(rows, (r) => r.donations)}</td>}
                  {show("week") && <td className="text-right font-semibold tabular-nums">{sum(rows, (r) => r.total)}</td>}
                  {show("month") && <td className={`text-right font-semibold tabular-nums ${divider}`}>{sum(rows, (r) => r.monthTotal)}</td>}
                  {show("status") && <td />}
                </tr>
              </tfoot>
            </DataTable>
          </div>

          {/* Celular: um cartão por membro, com as mesmas informações. */}
          <ul className="space-y-2 md:hidden">
            {rows.map((r) => (
              <li key={r.name} className={`rounded-xl border p-3 ${r.isNew ? "border-violet/50 bg-violet/10" : "border-line bg-sunken"}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    {name(r)}
                    <span className="block text-xs text-muted">{r.rank}</span>
                  </div>
                  <div className="w-24 shrink-0 text-right">
                    <span className="block text-[11px] text-muted">Banco</span>
                    <b className={`text-xl tabular-nums ${tone(r.bank)}`}>{signed(r.bank)}</b>
                    <BalanceBar value={r.bank} limit={limit} />
                  </div>
                </div>
                {weeks.length > 0 && (
                  <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="Saldo das semanas fechadas">
                    {weeks.map((w) => {
                      const entry = entryOf(r.name, w.start);
                      return (
                        <li key={w.start} className={`rounded-md px-2 py-1 text-center text-xs tabular-nums ${entry ? pill(entry.delta) : "bg-raised text-muted"}`}>
                          <span className="block text-[10px] text-muted">{fmtDay(w.start)}</span>
                          <b>{entry ? signed(entry.delta) : "–"}</b>
                          {entry && <span className="block text-[10px] text-muted">{entry.total} pts</span>}
                        </li>
                      );
                    })}
                  </ul>
                )}
                <dl className="mt-2 grid grid-cols-4 gap-2 text-sm">
                  {[
                    show("points") && ["Diárias", r.points],
                    show("donations") && ["Doações", r.donations],
                    show("week") && ["Semana", `${r.total}/${GUILD_RULES.goal}`],
                    show("month") && ["Mês", `${r.monthTotal}/${GUILD_RULES.monthGoal}`],
                  ]
                    .filter((x) => !!x)
                    .map(([label, value]) => (
                      <div key={label}>
                        <dt className="text-[11px] text-muted">{label}</dt>
                        <dd className="font-semibold tabular-nums">{value}</dd>
                      </div>
                    ))}
                </dl>
                {show("status") && (
                  <div className="mt-2">
                    <StatusBadge row={r} />
                  </div>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
      <p className="text-xs text-muted">
        Diárias e Doações = pontos da semana atual. Colunas de datas = saldo de cada semana fechada (total - {GUILD_RULES.goal}), com os pontos logo abaixo. “–” = ainda não estava na guilda. Toque no nome para ver o histórico.
      </p>
    </Card>
  );
}
