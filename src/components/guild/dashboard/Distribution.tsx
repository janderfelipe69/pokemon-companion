import { ChevronRight, PieChart } from "lucide-react";
import { MEMBER_STATUS, type MemberStatus } from "@/config/guildStatus";
import type { BoardRow } from "@/lib/guild/board";
import { Donut } from "../dashboardCharts";
import { NEW_COLOR, Panel, fmtDay, type Filter } from "./shared";

type Props = {
  counts: Record<MemberStatus, number>;
  total: number;
  newcomers: BoardRow[];
  newMemberDays: number;
  className?: string;
  onShow: (filter: Filter) => void;
  onSelectMember: (name: string) => void;
};

/** Situação dos membros na semana, com os novatos à parte (eles também contam numa das situações). */
export function Distribution({ counts, total, newcomers, newMemberDays, className, onShow, onSelectMember }: Props) {
  const keys = Object.keys(MEMBER_STATUS) as MemberStatus[];
  return (
    <Panel title="Situação dos membros" icon={<PieChart className="size-4 text-teal" aria-hidden />} hint="toque para ver quem é" className={className}>
      <div className="flex flex-wrap items-center justify-center gap-5">
        <Donut slices={keys.map((s) => ({ value: counts[s], color: MEMBER_STATUS[s].color, label: MEMBER_STATUS[s].label }))} label={`${counts.hit} de ${total} membros bateram a meta da semana`}>
          <span className="text-3xl font-bold leading-none tabular-nums">{total}</span>
          <span className="mt-1 text-xs text-muted">membros</span>
        </Donut>
        <ul className="min-w-0 flex-1 basis-48 space-y-1">
          {[...keys.map((s) => ({ id: s as Filter, label: MEMBER_STATUS[s].label, color: MEMBER_STATUS[s].color, n: counts[s] })), { id: "new" as Filter, label: "Novatos", color: NEW_COLOR, n: newcomers.length }].map((row) => (
            <li key={row.id} className={row.id === "new" ? "border-t border-line pt-1" : ""}>
              <button type="button" onClick={() => onShow(row.id)} className="flex min-h-9 w-full items-center gap-2 rounded-lg px-2 text-left text-sm hover:bg-raised">
                <span aria-hidden className="size-2.5 shrink-0 rounded-full" style={{ background: row.color }} />
                <span className="flex-1 truncate">{row.label}</span>
                <b className="tabular-nums">{row.n}</b>
                <span className="w-10 text-right text-xs tabular-nums text-muted">{total ? Math.round((row.n / total) * 100) : 0}%</span>
                <ChevronRight className="size-4 text-muted" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      </div>

      {newcomers.length > 0 && (
        <div className="mt-4 rounded-xl border border-violet/30 bg-violet/10 p-3">
          <p className="mb-2 text-xs font-semibold text-violet">Novatos (entraram há menos de {newMemberDays} dias)</p>
          <div className="flex flex-wrap gap-2">
            {newcomers.map((r) => (
              <button key={r.name} type="button" onClick={() => onSelectMember(r.name)} className="min-h-8 rounded-full border border-violet/40 bg-violet/10 px-3 text-sm hover:bg-violet/25">
                {r.name}
                {r.joinedAt ? ` · ${fmtDay(r.joinedAt)}` : ""}
              </button>
            ))}
          </div>
        </div>
      )}
    </Panel>
  );
}
