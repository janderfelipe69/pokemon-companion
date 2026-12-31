import { ChevronRight } from "lucide-react";
import type { BoardRow } from "@/lib/guild/board";
import type { Selection } from "./types";

export type Band = { label: string; color: string; test: (r: BoardRow) => boolean };

/** Quantas pessoas em cada faixa. Tocar numa faixa mostra essas pessoas no ranking. */
export function Histogram({ rows, bands, context, onSelect }: { rows: BoardRow[]; bands: Band[]; context: string; onSelect: (s: Selection) => void }) {
  const counted = bands.map((band) => ({ ...band, names: rows.filter(band.test).map((r) => r.name) }));
  const most = Math.max(1, ...counted.map((b) => b.names.length));
  return (
    <ul className="space-y-1">
      {counted.map((b) => (
        <li key={b.label}>
          <button
            type="button"
            disabled={b.names.length === 0}
            onClick={() => onSelect({ label: `${context}: ${b.label}`, names: b.names })}
            className="grid min-h-9 w-full grid-cols-[7rem_1fr_2rem_1rem] items-center gap-2 rounded-lg px-1 text-left text-xs hover:bg-raised disabled:pointer-events-none disabled:opacity-60"
          >
            <span className="text-muted">{b.label}</span>
            <span className="block h-3 rounded bg-ink">
              <span className="pb-grow-x block h-full rounded" style={{ width: `${(b.names.length / most) * 100}%`, background: b.color }} />
            </span>
            <b className="text-right text-sm tabular-nums">{b.names.length}</b>
            <ChevronRight className="size-3.5 text-muted" aria-hidden />
          </button>
        </li>
      ))}
    </ul>
  );
}
