"use client";

import { useMemo, useState } from "react";
import { Tabs } from "@/components/ui/Tabs";
import type { MemberStatus } from "@/config/guildStatus";
import type { BankSource } from "@/lib/guild/bank";
import { GUILD_RULES, type Board, type BoardRow } from "@/lib/guild/board";
import { AnalysisPanel } from "./charts/AnalysisPanel";
import type { Selection } from "./charts/types";
import { DashboardHeader } from "./dashboard/DashboardHeader";
import { Distribution } from "./dashboard/Distribution";
import { Highlights } from "./dashboard/Highlights";
import { Indicators } from "./dashboard/Indicators";
import { MemberRanking } from "./dashboard/MemberRanking";
import { Podium } from "./dashboard/Podium";
import { byName, statusOf, type Filter } from "./dashboard/shared";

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
  /** As exportações conhecidas (as mesmas do banco de pontos), para os gráficos por semana. */
  history: BankSource[];
  /** Linha dessa pessoa fica destacada. */
  highlightName?: string;
  onSelectMember: (name: string) => void;
};

/** Painel do quadro da guilda, o mesmo para a administração e para os membros. */
export function GuildDashboard({ board, history, highlightName, onSelectMember }: Props) {
  const R = GUILD_RULES;
  const rows = board.rows;
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [selection, setSelection] = useState<Selection | null>(null);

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
  const newcomers = useMemo(() => rows.filter((r) => r.isNew), [rows]);

  const goToRanking = () => document.getElementById("ranking-guilda")?.scrollIntoView({ behavior: "smooth", block: "start" });

  /** Filtra o ranking e leva até ele. */
  const show = (next: Filter) => {
    setFilter(next);
    setQuery("");
    setSelection(null);
    goToRanking();
  };

  /** Um recorte escolhido num gráfico: mostra só essas pessoas no ranking. */
  const select = (next: Selection) => {
    setSelection(next);
    setFilter("all");
    setQuery("");
    goToRanking();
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

      <AnalysisPanel board={board} history={history} onSelect={select} onSelectMember={onSelectMember} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Distribution counts={counts} total={rows.length} newcomers={newcomers} newMemberDays={R.newMemberDays} onShow={show} onSelectMember={onSelectMember} />
        <Highlights board={board} topMonth={topMonth} monthGoal={R.monthGoal} onSelectMember={onSelectMember} />
      </div>

      <Podium rows={podium} onSelectMember={onSelectMember} />

      <MemberRanking
        board={board}
        counts={counts}
        filter={filter}
        onFilter={(next) => {
          setFilter(next);
          setSelection(null);
        }}
        query={query}
        onQuery={setQuery}
        selection={selection}
        onClearSelection={() => setSelection(null)}
        highlightName={highlightName}
        onSelectMember={onSelectMember}
      />
    </div>
  );
}
