import { GUILD_RULES, type Board, type BoardRow } from "@/lib/guild/board";
import { Donut } from "../dashboardCharts";
import { Histogram, type Band } from "./Histogram";
import type { Selection } from "./types";

/** Faixas de progresso de uma meta, iguais para a semana e para o mês. */
function bandsFor(value: (r: BoardRow) => number, goal: number): Band[] {
  const ratio = (r: BoardRow) => value(r) / goal;
  return [
    { label: "meta batida", color: "#43d0b4", test: (r) => ratio(r) >= 1 },
    { label: "75% a 99%", color: "#6aa8ff", test: (r) => ratio(r) >= 0.75 && ratio(r) < 1 },
    { label: "50% a 74%", color: "#a78bfa", test: (r) => ratio(r) >= 0.5 && ratio(r) < 0.75 },
    { label: "25% a 49%", color: "#fbbf24", test: (r) => ratio(r) >= 0.25 && ratio(r) < 0.5 },
    { label: "menos de 25%", color: "#f87171", test: (r) => ratio(r) < 0.25 },
  ];
}

/** Gráfico 5: progresso das metas semanal e mensal, da guilda e de cada faixa de membros. */
export function GoalProgress({ board, onSelect }: { board: Board; onSelect: (s: Selection) => void }) {
  const rows = board.rows;
  const goals = [
    { title: "Meta da semana", context: "semana", goal: GUILD_RULES.goal, value: (r: BoardRow) => r.total, color: "#43d0b4" },
    { title: "Meta do mês", context: "mês", goal: GUILD_RULES.monthGoal, value: (r: BoardRow) => r.monthTotal, color: "#f2b84b" },
  ];

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {goals.map(({ title, context, goal, value, color }) => {
        const sum = rows.reduce((a, r) => a + value(r), 0);
        const target = goal * rows.length;
        // Só conta até a meta de cada um: o que sobra de um membro não preenche o que falta a outro.
        const filled = rows.reduce((a, r) => a + Math.min(goal, value(r)), 0);
        const progress = target ? Math.floor((filled / target) * 100) : 0;
        return (
          <section key={title} className="min-w-0 space-y-3">
            <h4 className="text-sm font-semibold">
              {title} <span className="font-normal text-muted">({goal} pontos por membro)</span>
            </h4>
            <div className="flex flex-wrap items-center gap-4">
              <Donut size={112} stroke={12} label={`${progress}% da ${title.toLowerCase()}`} slices={[{ label: "feito", value: filled, color }, { label: "falta", value: target - filled, color: "#2b3350" }]}>
                <span className="text-2xl font-bold tabular-nums">{progress}%</span>
              </Donut>
              <p className="min-w-40 flex-1 text-sm text-muted">
                <b className="text-fg">{rows.filter((r) => value(r) >= goal).length}</b> de {rows.length} bateram. Faltam <b className="text-fg">{target - filled}</b> pontos para todos baterem.
                <span className="mt-1 block text-xs">A guilda somou {sum} pontos.</span>
              </p>
            </div>
            <Histogram rows={rows} bands={bandsFor(value, goal)} context={context} onSelect={onSelect} />
          </section>
        );
      })}
    </div>
  );
}
