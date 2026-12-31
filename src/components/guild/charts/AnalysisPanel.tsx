"use client";

import { useMemo, useState } from "react";
import { LineChart } from "lucide-react";
import { Tabs } from "@/components/ui/Tabs";
import type { BankSource } from "@/lib/guild/bank";
import type { Board } from "@/lib/guild/board";
import { BankBalances } from "./BankBalances";
import { weeklySeries } from "./data";
import { GoalProgress } from "./GoalProgress";
import { MemberPerformance } from "./MemberPerformance";
import { PointsSplit } from "./PointsSplit";
import type { Metric, Selection } from "./types";
import { WeeklyEvolution } from "./WeeklyEvolution";

const TABS = [
  { id: "weeks", label: "Semanas" },
  { id: "split", label: "Diárias e doações" },
  { id: "members", label: "Membros" },
  { id: "bank", label: "Banco" },
  { id: "goals", label: "Metas" },
] as const;

type Props = { board: Board; history: BankSource[]; onSelect: (s: Selection) => void; onSelectMember: (name: string) => void };

/** Os cinco gráficos, um por aba, para analisar sem rolar a página inteira. */
export function AnalysisPanel({ board, history, onSelect, onSelectMember }: Props) {
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("weeks");
  const [metric, setMetric] = useState<Metric>("total");
  const weeks = useMemo(() => weeklySeries(board, history), [board, history]);

  return (
    <section aria-labelledby="titulo-analise" className="min-w-0 space-y-4 rounded-2xl border border-line bg-panel p-4 shadow-card sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 id="titulo-analise" className="flex items-center gap-2 text-lg font-semibold">
          <LineChart className="size-5 text-gold" aria-hidden /> Análise de desempenho
        </h3>
        <Tabs label="Gráficos" idPrefix="analise" items={TABS} value={tab} onChange={setTab} />
      </div>
      <div role="tabpanel" id={`analise-panel-${tab}`} aria-labelledby={`analise-tab-${tab}`}>
        {tab === "weeks" && <WeeklyEvolution board={board} weeks={weeks} onSelect={onSelect} />}
        {tab === "split" && (
          <PointsSplit
            board={board}
            weeks={weeks}
            onCompare={(next) => {
              setMetric(next);
              setTab("members");
            }}
          />
        )}
        {tab === "members" && <MemberPerformance board={board} metric={metric} onMetric={setMetric} onSelect={onSelect} onSelectMember={onSelectMember} />}
        {tab === "bank" && <BankBalances board={board} onSelect={onSelect} onSelectMember={onSelectMember} />}
        {tab === "goals" && <GoalProgress board={board} onSelect={onSelect} />}
      </div>
    </section>
  );
}
