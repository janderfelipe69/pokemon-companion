import type { ReactNode } from "react";
import type { MemberStatus } from "@/config/guildStatus";
import type { BoardRow } from "@/lib/guild/board";

/** Peças e formatações usadas pelas seções do painel. Os cálculos continuam em lib/guild. */

export type Filter = "all" | MemberStatus | "new";
export type Sort = "alpha" | "total" | "bank" | "month";

export const POINTS_COLOR = "#43d0b4";
export const DONATIONS_COLOR = "#fbbf24";
export const NEW_COLOR = "#a78bfa";

export const statusOf = (r: BoardRow): MemberStatus => (r.goalHit ? "hit" : r.covered ? "covered" : r.atRisk ? "risk" : "going");
export const signed = (n: number) => (n > 0 ? `+${n}` : String(n));
export const fmtDay = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
export const initials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .map((w) => Array.from(w)[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
export const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
export const byName = (a: BoardRow, b: BoardRow) => a.name.localeCompare(b.name, "pt-BR", { sensitivity: "base", numeric: true });

export function Avatar({ name, color, size = "size-10" }: { name: string; color: string; size?: string }) {
  return (
    <span className={`flex ${size} shrink-0 items-center justify-center rounded-full border-2 bg-ink text-xs font-bold`} style={{ borderColor: color, color }} aria-hidden>
      {initials(name)}
    </span>
  );
}

export function Panel({ title, hint, icon, className = "", children }: { title: ReactNode; hint?: ReactNode; icon?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <section className={`min-w-0 rounded-2xl border border-line bg-panel p-4 shadow-card sm:p-5 ${className}`}>
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h3 className="flex items-center gap-2 text-base font-semibold">
          {icon}
          {title}
        </h3>
        {hint && <span className="text-xs text-muted">{hint}</span>}
      </div>
      {children}
    </section>
  );
}

/** Barra dividida entre diárias e doações. */
export function SplitBar({ points, donations, className = "h-2" }: { points: number; donations: number; className?: string }) {
  const total = points + donations;
  return (
    <span className={`flex overflow-hidden rounded-full bg-ink ${className}`} role="img" aria-label={`${points} pontos de diárias e ${donations} de doações`}>
      <span style={{ width: `${total ? (points / total) * 100 : 0}%`, background: POINTS_COLOR }} />
      <span style={{ width: `${total ? (donations / total) * 100 : 0}%`, background: DONATIONS_COLOR }} />
    </span>
  );
}
