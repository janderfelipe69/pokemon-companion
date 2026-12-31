import { Crown, Trophy } from "lucide-react";
import type { BoardRow } from "@/lib/guild/board";
import { Avatar, Panel, SplitBar } from "./shared";

const PLACES = [
  { ring: "#f2b84b", step: "from-[#f6c565]/90 to-[#a8741a]/30", height: "h-28", label: "1º" },
  { ring: "#cbd5e1", step: "from-[#cbd5e1]/80 to-[#6b7a90]/25", height: "h-20", label: "2º" },
  { ring: "#d6894b", step: "from-[#e39a5c]/80 to-[#8a4f22]/25", height: "h-14", label: "3º" },
];

/** Os três maiores totais da semana (empate por nome). */
export function Podium({ rows, className, onSelectMember }: { rows: BoardRow[]; className?: string; onSelectMember: (name: string) => void }) {
  return (
    <Panel title="Pódio" hint="pontos da semana" icon={<Trophy className="size-4 text-gold" aria-hidden />} className={`flex flex-col ${className ?? ""}`}>
      <ol className="flex flex-1 items-end justify-center gap-2 pt-2 sm:gap-4">
        {/* Na tela: 2º, 1º, 3º */}
        {[1, 0, 2].map((i) => {
          const r = rows[i];
          if (!r) return null;
          const place = PLACES[i]!;
          return (
            <li key={r.name} className="min-w-0 max-w-44 flex-1">
              <button type="button" onClick={() => onSelectMember(r.name)} className="group flex w-full flex-col items-center text-center" aria-label={`${place.label} lugar: ${r.name}, ${r.total} pontos`}>
                {i === 0 && <Crown className="mb-1 size-6 text-gold" aria-hidden />}
                <Avatar name={r.name} color={place.ring} size={i === 0 ? "size-16" : "size-12"} />
                <span className="mt-2 w-full truncate text-sm font-semibold group-hover:text-gold">{r.name}</span>
                <span className="text-xs text-muted">{r.rank}</span>
                <span className="mt-1 text-2xl font-bold leading-none tabular-nums" style={{ color: place.ring }}>
                  {r.total}
                </span>
                <SplitBar points={r.points} donations={r.donations} className="mb-2 mt-2 h-1.5 w-4/5" />
                <span className={`flex w-full items-start justify-center rounded-t-2xl border-t-2 bg-gradient-to-b pt-2 text-xl font-bold group-hover:brightness-110 ${place.step} ${place.height}`} style={{ borderColor: place.ring }}>
                  {place.label}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </Panel>
  );
}
