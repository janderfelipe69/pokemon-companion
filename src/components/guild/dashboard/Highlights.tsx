import { CalendarRange, ChevronRight, Gift, ListChecks, PiggyBank, Sparkles, Star, TrendingUp, type LucideIcon } from "lucide-react";
import type { Board, BoardRow } from "@/lib/guild/board";
import { Panel, signed } from "./shared";

type Item = { label: string; icon: LucideIcon; row: BoardRow | null; value: string; empty?: string };

/** Quem se destaca em cada critério. Os vencedores vêm de computeBoard. */
export function Highlights({ board, topMonth, monthGoal, className, onSelectMember }: { board: Board; topMonth: BoardRow | null; monthGoal: number; className?: string; onSelectMember: (name: string) => void }) {
  const items: Item[] = [
    // computeBoard deixa líder e vice de fora deste.
    { label: "Maior pontuação (sem líder e vice)", icon: Star, row: board.topTotal, value: `${board.topTotal.total} pts` },
    { label: "Mais diárias", icon: ListChecks, row: board.topPoints, value: `${board.topPoints.points} pts` },
    { label: "Mais doações", icon: Gift, row: board.topDonations, value: `${board.topDonations.donations} pts` },
    { label: "Maior banco", icon: PiggyBank, row: board.topBank, value: board.topBank ? signed(board.topBank.bank) : "", empty: "Ninguém com banco positivo" },
    { label: "Maior nível", icon: TrendingUp, row: board.topLevel, value: `Nível ${board.topLevel.level}` },
    { label: "Mais pontos no mês", icon: CalendarRange, row: topMonth, value: topMonth ? `${topMonth.monthTotal}/${monthGoal}` : "" },
  ];

  return (
    <Panel title="Destaques" icon={<Sparkles className="size-4 text-violet" aria-hidden />} className={className}>
      <ul className="space-y-1.5">
        {items.map(({ label, icon: Icon, row, value, empty }) => {
          const body = (
            <>
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-gold/10 text-gold">
                <Icon className="size-4" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-xs text-muted">{label}</span>
                <span className={`block truncate text-sm font-semibold ${row ? "" : "text-muted"}`}>{row?.name ?? empty ?? "Sem dados"}</span>
              </span>
              {row && <b className="text-sm tabular-nums text-gold">{value}</b>}
              {row && <ChevronRight className="size-4 shrink-0 text-muted" aria-hidden />}
            </>
          );
          return (
            <li key={label}>
              {row ? (
                <button type="button" onClick={() => onSelectMember(row.name)} className="flex w-full items-center gap-3 rounded-xl border border-line bg-sunken px-2.5 py-2 text-left transition-colors hover:border-gold/50 hover:bg-raised">
                  {body}
                </button>
              ) : (
                <div className="flex items-center gap-3 rounded-xl border border-dashed border-line px-2.5 py-2">{body}</div>
              )}
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}
