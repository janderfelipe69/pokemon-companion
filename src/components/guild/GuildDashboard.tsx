"use client";

import { useMemo, useState } from "react";
import { BarChart3 } from "lucide-react";
import { Tabs } from "@/components/ui/Tabs";
import type { MemberStatus } from "@/config/guildStatus";
import { GUILD_RULES, type Board, type BoardRow } from "@/lib/guild/board";
import { WeekBars, type WeekBar } from "./dashboardCharts";
import { DashboardHeader } from "./dashboard/DashboardHeader";
import { Distribution } from "./dashboard/Distribution";
import { Highlights, TopBanks } from "./dashboard/Highlights";
import { Indicators } from "./dashboard/Indicators";
import { MemberRanking } from "./dashboard/MemberRanking";
import { Podium } from "./dashboard/Podium";
import { Panel, byName, fmtDay, statusOf, type Filter } from "./dashboard/shared";

/** Troca entre o painel e a imagem (a imagem é a que vai para o Discord). */
export function BoardViewTabs({ view, onChange }: { view: "painel" | "imagem"; onChange: (v: "painel" | "imagem") => void }) {
  return (
    <Tabs
      label="Como ver o quadro"
      items={[
        { id: "painel", label: "Painel" },
        { id: "imagem", label: "Imagem para o Discord" },
      ]}
      value={view}
      onChange={onChange}
    />
  );
}

type Props = {
  board: Board;
  /** Linha dessa pessoa fica destacada. */
  highlightName?: string;
  onSelectMember: (name: string) => void;
};

/** Painel do quadro da guilda, o mesmo para a administração e para os membros. */
export function GuildDashboard({ board, highlightName, onSelectMember }: Props) {
  const R = GUILD_RULES;
  const rows = board.rows;
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");

  const counts = useMemo(() => {
    const c: Record<MemberStatus, number> = { hit: 0, covered: 0, going: 0, risk: 0 };
    for (const r of rows) c[statusOf(r)]++;
    return { ...c, new: rows.filter((r) => r.isNew).length };
  }, [rows]);

  const monthDone = useMemo(() => rows.filter((r) => r.monthTotal >= R.monthGoal).length, [rows, R.monthGoal]);
  const points = rows.reduce((a, r) => a + r.points, 0);
  const donations = rows.reduce((a, r) => a + r.donations, 0);
  const average = rows.length ? Math.round((points + donations) / rows.length) : 0;

  const podium = useMemo(() => [...rows].sort((a, b) => b.total - a.total || byName(a, b)).slice(0, 3), [rows]);
  const topMonth = useMemo(() => rows.reduce<BoardRow | null>((best, r) => (!best || r.monthTotal > best.monthTotal ? r : best), null), [rows]);
  const topBanks = useMemo(() => [...rows].filter((r) => r.bank > 0).sort((a, b) => b.bank - a.bank || byName(a, b)).slice(0, 6), [rows]);
  const newcomers = useMemo(() => rows.filter((r) => r.isNew), [rows]);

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

  /** Filtra o ranking e leva até ele. */
  const show = (next: Filter) => {
    setFilter(next);
    setQuery("");
    document.getElementById("ranking-guilda")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="space-y-5">
      <DashboardHeader board={board} />

      <Indicators
        members={rows.length}
        newcomers={counts.new}
        totalPoints={board.totals.guild}
        points={points}
        donations={donations}
        average={average}
        hit={counts.hit}
        risk={counts.risk}
        monthDone={monthDone}
        goal={R.goal}
        monthGoal={R.monthGoal}
        riskThreshold={R.riskThreshold}
        onShow={show}
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <Distribution
          counts={counts}
          total={rows.length}
          newcomers={newcomers}
          newMemberDays={R.newMemberDays}
          className={weekBars.length > 0 ? "lg:col-span-3" : "lg:col-span-5"}
          onShow={show}
          onSelectMember={onSelectMember}
        />
        {weekBars.length > 0 && (
          <Panel title="Semana a semana" hint="pontos de todos os membros" icon={<BarChart3 className="size-4 text-info" aria-hidden />} className="flex flex-col lg:col-span-2">
            <WeekBars bars={weekBars} goal={rows.length * R.goal} />
          </Panel>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <Podium rows={podium} className="lg:col-span-3" onSelectMember={onSelectMember} />
        <Highlights board={board} topMonth={topMonth} monthGoal={R.monthGoal} className="lg:col-span-2" onSelectMember={onSelectMember} />
      </div>

      <TopBanks rows={topBanks} onSelectMember={onSelectMember} />

      <MemberRanking
        board={board}
        counts={counts}
        filter={filter}
        onFilter={setFilter}
        query={query}
        onQuery={setQuery}
        highlightName={highlightName}
        onSelectMember={onSelectMember}
      />
    </div>
  );
}
