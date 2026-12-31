"use client";

import { useMemo, useState } from "react";
import { Target, Trophy, TriangleAlert, Users } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { GUILD_RULES, type Board, type BoardRow } from "@/lib/guild/board";
import { Donut, WeekBars, type Slice, type WeekBar } from "./dashboardCharts";

type Status = "hit" | "covered" | "going" | "risk";
type Filter = "all" | Status | "new";
type Sort = "alpha" | "total" | "bank" | "month";

const STATUS: Record<Status, { label: string; color: string; text: string }> = {
  hit: { label: "Meta batida", color: "#43d0b4", text: "text-teal" },
  covered: { label: "Banco cobre", color: "#fbbf24", text: "text-amber-300" },
  going: { label: "Em andamento", color: "#6aa8ff", text: "text-blue-300" },
  risk: { label: "Em risco", color: "#f87171", text: "text-red-400" },
};
const POINTS_COLOR = "#43d0b4";
const DONATIONS_COLOR = "#fbbf24";
const NEW_COLOR = "#a78bfa";

const statusOf = (r: BoardRow): Status => (r.goalHit ? "hit" : r.covered ? "covered" : r.atRisk ? "risk" : "going");
const signed = (n: number) => (n > 0 ? `+${n}` : String(n));
const fmtDay = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
const initials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .map((w) => Array.from(w)[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
const byName = (a: BoardRow, b: BoardRow) => a.name.localeCompare(b.name, "pt-BR", { sensitivity: "base", numeric: true });

const MEDALS = [
  { ring: "#f2b84b", bar: "from-[#f6c565] to-[#a8741a]", label: "1º" },
  { ring: "#cbd5e1", bar: "from-[#cbd5e1] to-[#6b7a90]", label: "2º" },
  { ring: "#d6894b", bar: "from-[#e39a5c] to-[#8a4f22]", label: "3º" },
];

function Avatar({ name, color, size = "size-10" }: { name: string; color: string; size?: string }) {
  return (
    <span className={`flex ${size} shrink-0 items-center justify-center rounded-full border-2 bg-ink text-xs font-bold`} style={{ borderColor: color, color }} aria-hidden>
      {initials(name)}
    </span>
  );
}

function SectionTitle({ icon, children, hint }: { icon?: React.ReactNode; children: React.ReactNode; hint?: string }) {
  return (
    <div className="mb-3 flex items-baseline justify-between gap-3">
      <h3 className="flex items-center gap-2 text-base font-semibold">
        {icon}
        {children}
      </h3>
      {hint && <span className="text-xs text-muted">{hint}</span>}
    </div>
  );
}

/** Troca entre o painel e a imagem (a imagem é a que vai para o Discord). */
export function BoardViewTabs({ view, onChange }: { view: "painel" | "imagem"; onChange: (v: "painel" | "imagem") => void }) {
  const tab = (id: "painel" | "imagem", label: string) => (
    <button
      type="button"
      role="tab"
      aria-selected={view === id}
      onClick={() => onChange(id)}
      className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${view === id ? "bg-gold text-ink" : "text-muted hover:text-fg"}`}
    >
      {label}
    </button>
  );
  return (
    <div role="tablist" aria-label="Como ver o quadro" className="inline-flex gap-1 rounded-xl border border-line bg-panel p-1">
      {tab("painel", "Painel")}
      {tab("imagem", "Imagem para o Discord")}
    </div>
  );
}

type Props = {
  board: Board;
  /** Linha dessa pessoa fica destacada. */
  highlightName?: string;
  onSelectMember: (name: string) => void;
};

/** Painel visual do quadro da guilda: indicadores, pódio, gráficos e ranking clicável. */
export function GuildDashboard({ board, highlightName, onSelectMember }: Props) {
  const R = GUILD_RULES;
  const rows = board.rows;
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<Sort>("alpha");

  const counts = useMemo(() => {
    const c: Record<Status, number> = { hit: 0, covered: 0, going: 0, risk: 0 };
    for (const r of rows) c[statusOf(r)]++;
    return { ...c, new: rows.filter((r) => r.isNew).length };
  }, [rows]);

  const monthDone = useMemo(() => rows.filter((r) => r.monthTotal >= R.monthGoal).length, [rows, R.monthGoal]);
  const points = rows.reduce((a, r) => a + r.points, 0);
  const donations = rows.reduce((a, r) => a + r.donations, 0);
  const avg = rows.length ? Math.round((points + donations) / rows.length) : 0;
  const scaleMax = Math.max(R.goal * 1.25, ...rows.map((r) => r.total));

  const podium = useMemo(() => [...rows].sort((a, b) => b.total - a.total || byName(a, b)).slice(0, 3), [rows]);
  const topMonth = useMemo(() => rows.reduce<BoardRow | null>((best, r) => (!best || r.monthTotal > best.monthTotal ? r : best), null), [rows]);

  const weekBars = useMemo<WeekBar[]>(() => {
    const bank = board.bank;
    if (!bank) return [];
    const bars: WeekBar[] = bank.closedWeeks.map((w) => {
      let total = 0;
      for (const m of bank.byMember.values()) total += m.weeks.find((x) => x.start === w.start)?.total ?? 0;
      return { label: fmtDay(w.start), value: total, open: false };
    });
    bars.push({ label: fmtDay(bank.currentWeek.start), value: rows.reduce((a, r) => a + r.total, 0), open: true });
    return bars;
  }, [board.bank, rows]);

  const topBanks = useMemo(() => [...rows].filter((r) => r.bank > 0).sort((a, b) => b.bank - a.bank || byName(a, b)).slice(0, 6), [rows]);
  const newcomers = useMemo(() => rows.filter((r) => r.isNew), [rows]);

  const visible = useMemo(() => {
    const keep = (r: BoardRow) => (filter === "all" ? true : filter === "new" ? r.isNew : statusOf(r) === filter);
    const list = rows.filter(keep);
    if (sort === "alpha") return null; // agrupado por cargo
    const key: Record<Exclude<Sort, "alpha">, (r: BoardRow) => number> = { total: (r) => r.total, bank: (r) => r.bank, month: (r) => r.monthTotal };
    return list.sort((a, b) => key[sort](b) - key[sort](a) || byName(a, b));
  }, [rows, filter, sort]);

  const goFilter = (f: Filter) => {
    setFilter(f);
    document.getElementById("ranking-guilda")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const highlights: { label: string; row: BoardRow | null; value: string }[] = [
    { label: "Mais diárias", row: board.topPoints, value: `${board.topPoints.points} pts` },
    { label: "Mais doações", row: board.topDonations, value: `${board.topDonations.donations} pts` },
    { label: "Mais pontos no mês", row: topMonth, value: topMonth ? `${topMonth.monthTotal}/${R.monthGoal}` : "" },
    { label: "Maior banco", row: board.topBank, value: board.topBank ? signed(board.topBank.bank) : "" },
    { label: "Maior nível", row: board.topLevel, value: `Nível ${board.topLevel.level}` },
  ];

  const filters: { id: Filter; label: string; n: number; color: string }[] = [
    { id: "all", label: "Todos", n: rows.length, color: "#e8ebf3" },
    { id: "hit", label: "Meta batida", n: counts.hit, color: STATUS.hit.color },
    { id: "covered", label: "Banco cobre", n: counts.covered, color: STATUS.covered.color },
    { id: "going", label: "Em andamento", n: counts.going, color: STATUS.going.color },
    { id: "risk", label: "Em risco", n: counts.risk, color: STATUS.risk.color },
    { id: "new", label: "Novatos", n: counts.new, color: NEW_COLOR },
  ];

  const slices: Slice[] = (Object.keys(STATUS) as Status[]).map((s) => ({ value: counts[s], color: STATUS[s].color, label: STATUS[s].label }));
  const weekLabel = board.bank ? `Semana ${fmtDay(board.bank.currentWeek.start)} a ${fmtDay(board.bank.currentWeek.end)}` : "";

  const renderRow = (r: BoardRow) => {
    const st = statusOf(r);
    const mine = highlightName ? sameName(r.name, highlightName) : false;
    const color = r.isNew ? NEW_COLOR : STATUS[st].color;
    return (
      <li key={r.name}>
        <button
          type="button"
          onClick={() => onSelectMember(r.name)}
          aria-label={`Ver o histórico de ${r.name}`}
          className={`group block w-full rounded-xl border border-l-4 p-3 text-left transition hover:border-gold/60 hover:bg-raised ${
            r.isNew ? "border-violet-400/50 bg-gradient-to-r from-violet-500/20 to-panel" : "border-line bg-panel"
          } ${mine ? "ring-2 ring-blue-400/70" : ""}`}
          style={{ borderLeftColor: color }}
        >
          <div className="flex items-center gap-3">
            <Avatar name={r.name} color={color} />
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className={`truncate font-semibold ${r.isNew ? "text-violet-300" : ""}`}>{r.name}</span>
                {r.maxPoints && <span title={`${R.dailyWeekMax} pontos de diárias`} className="text-gold">★</span>}
                {r.isNew && <span className="rounded-full border border-violet-400/50 bg-violet-400/15 px-2 py-0.5 text-[11px] font-semibold text-violet-300">novo{r.joinedAt ? ` · ${fmtDay(r.joinedAt)}` : ""}</span>}
                {mine && <span className="rounded-full border border-blue-400/50 bg-blue-400/15 px-2 py-0.5 text-[11px] font-semibold text-blue-300">você</span>}
              </p>
              <p className="text-xs text-muted">
                {r.rank} · Nível {r.level}
                {r.levelDelta ? <span className={r.levelDelta > 0 ? "text-teal" : "text-red-400"}> ({r.levelDelta > 0 ? `+${r.levelDelta}` : r.levelDelta})</span> : null}
                {r.daysOffline !== null ? ` · há ${r.daysOffline}d offline` : ""}
              </p>
            </div>
            <div className="text-right">
              <p className={`text-xl font-bold leading-none tabular-nums ${STATUS[st].text}`}>
                {r.total}
                <span className="text-xs font-normal text-muted">/{R.goal}</span>
              </p>
              <p className={`mt-1 text-xs font-semibold tabular-nums ${r.bank > 0 ? "text-teal" : r.bank < 0 ? "text-red-400" : "text-muted"}`}>banco {signed(r.bank)}</p>
            </div>
          </div>

          <div className="mt-2.5 flex items-center gap-3">
            <div className="relative h-3 flex-1 overflow-hidden rounded-full bg-ink" role="img" aria-label={`${r.points} pontos de diárias e ${r.donations} de doações`}>
              <div className="absolute inset-y-0 left-0 flex" style={{ width: `${Math.min(100, (r.total / scaleMax) * 100)}%` }}>
                <div style={{ width: `${r.total ? (r.points / r.total) * 100 : 0}%`, background: POINTS_COLOR }} />
                <div style={{ width: `${r.total ? (r.donations / r.total) * 100 : 0}%`, background: DONATIONS_COLOR }} />
              </div>
              <div className="absolute inset-y-0 w-0.5 bg-gold" style={{ left: `${(R.goal / scaleMax) * 100}%` }} title={`Meta: ${R.goal}`} />
            </div>
            <span className="w-24 shrink-0 text-right text-xs tabular-nums text-muted">
              mês <b className={r.monthTotal >= R.monthGoal ? "text-teal" : "text-fg"}>{r.monthTotal}</b>/{R.monthGoal}
            </span>
          </div>
        </button>
      </li>
    );
  };

  return (
    <div className="space-y-5">
      {/* Faixa da guilda */}
      <section className="overflow-hidden rounded-2xl border border-line bg-gradient-to-br from-[#1c2748] via-panel to-ink p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/guild/emblem.png" alt="" className="size-16 shrink-0 rounded-full border-2 border-gold/60 bg-ink object-cover" />
          <div className="min-w-0">
            <h2 className="truncate text-2xl font-semibold tracking-tight">{board.guildLabel}</h2>
            <p className="text-sm text-muted">
              {weekLabel}
              {board.bank && <span className="capitalize"> · {board.bank.monthLabel}</span>}
            </p>
          </div>
          <dl className="ml-auto flex gap-6 sm:gap-8">
            {[
              { n: rows.length, label: "membros", color: "#6aa8ff" },
              { n: counts.hit, label: "bateram a meta", color: STATUS.hit.color },
              { n: counts.risk, label: "em risco", color: STATUS.risk.color },
            ].map((s) => (
              <div key={s.label} className="text-center">
                <dd className="text-3xl font-bold tabular-nums" style={{ color: s.color }}>
                  {s.n}
                </dd>
                <dt className="text-xs text-muted">{s.label}</dt>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Três indicadores */}
      <section className="grid gap-4 lg:grid-cols-3">
        <Card>
          <SectionTitle icon={<Target className="size-4 text-teal" aria-hidden />}>Meta da semana</SectionTitle>
          <div className="flex items-center gap-4">
            <Donut slices={slices} label={`${counts.hit} de ${rows.length} membros bateram a meta da semana`}>
              <span className="text-3xl font-bold leading-none tabular-nums">{counts.hit}</span>
              <span className="mt-1 text-xs text-muted">de {rows.length}</span>
            </Donut>
            <ul className="min-w-0 flex-1 space-y-1.5 text-sm">
              {(Object.keys(STATUS) as Status[]).map((s) => (
                <li key={s}>
                  <button type="button" onClick={() => goFilter(s)} className="flex w-full items-center gap-2 rounded-md px-1 py-0.5 text-left hover:bg-raised">
                    <span className="size-2.5 shrink-0 rounded-full" style={{ background: STATUS[s].color }} />
                    <span className="flex-1 truncate text-muted">{STATUS[s].label}</span>
                    <b className="tabular-nums">{counts[s]}</b>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </Card>

        <Card>
          <SectionTitle icon={<Users className="size-4 text-gold" aria-hidden />}>Pontos da guilda na semana</SectionTitle>
          <p className="text-4xl font-bold tabular-nums text-gold">{board.totals.guild}</p>
          <p className="mt-0.5 text-sm text-muted">média de {avg} pontos por membro</p>
          <div className="mt-4 flex h-3.5 overflow-hidden rounded-full bg-ink" role="img" aria-label={`${points} pontos de diárias e ${donations} de doações`}>
            <div style={{ width: `${points + donations ? (points / (points + donations)) * 100 : 0}%`, background: POINTS_COLOR }} />
            <div style={{ width: `${points + donations ? (donations / (points + donations)) * 100 : 0}%`, background: DONATIONS_COLOR }} />
          </div>
          <div className="mt-2 flex justify-between text-xs">
            <span className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-full" style={{ background: POINTS_COLOR }} /> Diárias <b className="tabular-nums">{points}</b>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-full" style={{ background: DONATIONS_COLOR }} /> Doações <b className="tabular-nums">{donations}</b>
            </span>
          </div>
        </Card>

        <Card>
          <SectionTitle icon={<Trophy className="size-4 text-violet-300" aria-hidden />}>Meta do mês ({R.monthGoal})</SectionTitle>
          <div className="flex items-center gap-4">
            <Donut
              slices={[
                { value: monthDone, color: "#43d0b4", label: "Fecharam o mês" },
                { value: rows.length - monthDone, color: "#3a4160", label: "Ainda não" },
              ]}
              label={`${monthDone} de ${rows.length} membros já fecharam a meta do mês`}
            >
              <span className="text-3xl font-bold leading-none tabular-nums">{monthDone}</span>
              <span className="mt-1 text-xs text-muted">de {rows.length}</span>
            </Donut>
            <p className="text-sm text-muted">
              já fecharam os <b className="text-fg">{R.monthGoal}</b> pontos do mês. {board.bank ? <span className="capitalize">{board.bank.monthLabel}</span> : null}
            </p>
          </div>
        </Card>
      </section>

      {newcomers.length > 0 && (
        <section className="flex flex-wrap items-center gap-2 rounded-xl border border-violet-400/40 bg-violet-400/10 px-4 py-3 text-sm">
          <span className="font-semibold text-violet-300">Novatos ({R.newMemberDays} dias):</span>
          {newcomers.map((r) => (
            <button key={r.name} type="button" onClick={() => onSelectMember(r.name)} className="rounded-full border border-violet-400/50 bg-violet-400/15 px-3 py-0.5 text-violet-200 hover:bg-violet-400/25">
              {r.name}
              {r.joinedAt ? ` · ${fmtDay(r.joinedAt)}` : ""}
            </button>
          ))}
        </section>
      )}

      {/* Pódio e destaques */}
      <section className="grid gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <SectionTitle icon={<Trophy className="size-4 text-gold" aria-hidden />} hint="pontos da semana">
            Pódio
          </SectionTitle>
          <div className="flex items-end justify-center gap-3 pt-2 sm:gap-5">
            {[1, 0, 2].map((i) => {
              const r = podium[i];
              if (!r) return null;
              const m = MEDALS[i]!;
              const heights = ["h-32", "h-24", "h-20"];
              return (
                <button key={r.name} type="button" onClick={() => onSelectMember(r.name)} className="flex w-28 flex-col items-center text-center sm:w-36" aria-label={`${m.label} lugar: ${r.name}, ${r.total} pontos`}>
                  <span className="mb-2 flex size-12 items-center justify-center rounded-full border-[3px] bg-ink text-sm font-bold" style={{ borderColor: m.ring, color: m.ring }}>
                    {initials(r.name)}
                  </span>
                  <span className="w-full truncate text-sm font-semibold">{r.name}</span>
                  <span className="mb-2 text-lg font-bold tabular-nums" style={{ color: m.ring }}>
                    {r.total} <span className="text-xs font-normal text-muted">pts</span>
                  </span>
                  <span className={`flex w-full items-start justify-center rounded-t-xl bg-gradient-to-b pt-2 text-xl font-bold text-ink ${m.bar} ${heights[i]}`}>{m.label}</span>
                </button>
              );
            })}
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <SectionTitle>Destaques</SectionTitle>
          <ul className="space-y-2">
            {highlights
              .filter((h) => h.row)
              .map((h) => (
                <li key={h.label}>
                  <button type="button" onClick={() => onSelectMember(h.row!.name)} className="flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left hover:bg-raised">
                    <Avatar name={h.row!.name} color="#f2b84b" size="size-9" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs text-muted">{h.label}</span>
                      <span className="block truncate text-sm font-semibold">{h.row!.name}</span>
                    </span>
                    <b className="text-sm tabular-nums text-gold">{h.value}</b>
                  </button>
                </li>
              ))}
          </ul>
        </Card>
      </section>

      {/* Gráficos */}
      <section className="grid gap-4 lg:grid-cols-5">
        {weekBars.length > 0 && (
          <Card className="lg:col-span-3">
            <SectionTitle hint="pontos de todos os membros por semana">
              Semana a semana{board.bank ? <span className="ml-1 capitalize text-muted">· {board.bank.monthLabel}</span> : null}
            </SectionTitle>
            <WeekBars bars={weekBars} goal={rows.length * R.goal} />
          </Card>
        )}
        <Card className={weekBars.length > 0 ? "lg:col-span-2" : "lg:col-span-5"}>
          <SectionTitle hint="pontos acima da meta guardados no mês">Maiores bancos</SectionTitle>
          {topBanks.length === 0 ? (
            <p className="text-sm text-muted">Ninguém tem banco positivo ainda.</p>
          ) : (
            <ul className="space-y-3">
              {topBanks.map((r) => (
                <li key={r.name}>
                  <button type="button" onClick={() => onSelectMember(r.name)} className="block w-full text-left">
                    <span className="mb-1 flex items-baseline justify-between text-sm">
                      <span className="truncate font-medium">{r.name}</span>
                      <b className="tabular-nums text-teal">{signed(r.bank)}</b>
                    </span>
                    <span className="block h-2.5 overflow-hidden rounded-full bg-ink">
                      <span className="block h-full rounded-full bg-gradient-to-r from-[#1d8b79] to-[#43d0b4]" style={{ width: `${(r.bank / topBanks[0]!.bank) * 100}%` }} />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </section>

      {/* Ranking */}
      <section id="ranking-guilda" className="scroll-mt-24 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-lg font-semibold">Todos os membros</h3>
          <label className="flex items-center gap-2 text-sm text-muted">
            Ordenar por
            <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="rounded-lg border border-line bg-raised px-3 py-1.5 text-sm text-fg">
              <option value="alpha">Nome (por cargo)</option>
              <option value="total">Pontos da semana</option>
              <option value="bank">Banco</option>
              <option value="month">Pontos do mês</option>
            </select>
          </label>
        </div>

        <div role="group" aria-label="Filtrar membros" className="flex flex-wrap gap-2">
          {filters.map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={filter === f.id}
              onClick={() => setFilter(f.id)}
              className={`flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm transition-colors ${filter === f.id ? "border-gold bg-gold/15 text-fg" : "border-line bg-panel text-muted hover:border-gold/50 hover:text-fg"}`}
            >
              <span className="size-2.5 rounded-full" style={{ background: f.color }} />
              {f.label}
              <b className="tabular-nums">{f.n}</b>
            </button>
          ))}
        </div>

        <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full" style={{ background: POINTS_COLOR }} /> diárias
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full" style={{ background: DONATIONS_COLOR }} /> doações
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-0.5 bg-gold" /> meta de {R.goal}
          </span>
          <span>· clique em um membro para ver o histórico</span>
        </p>

        {visible === null ? (
          board.sections.map((section) => {
            const list = section.members.filter((r) => (filter === "all" ? true : filter === "new" ? r.isNew : statusOf(r) === filter));
            if (list.length === 0) return null;
            return (
              <div key={section.tier} className="space-y-2">
                <h4 className="pt-2 text-sm font-semibold text-muted">
                  {section.tier} <span className="font-normal">({list.length})</span>
                </h4>
                <ul className="grid gap-2 xl:grid-cols-2">{list.map(renderRow)}</ul>
              </div>
            );
          })
        ) : (
          <ul className="grid gap-2 xl:grid-cols-2">{visible.map(renderRow)}</ul>
        )}

        {(visible === null ? board.sections.every((s) => s.members.every((r) => !(filter === "all" ? true : filter === "new" ? r.isNew : statusOf(r) === filter))) : visible.length === 0) && (
          <p className="flex items-center gap-2 rounded-xl border border-line bg-panel px-4 py-6 text-sm text-muted">
            <TriangleAlert className="size-4" aria-hidden /> Ninguém nesse filtro.
          </p>
        )}
      </section>
    </div>
  );
}
