import type { ReactNode } from "react";

export type Slice = { value: number; color: string; label: string };

/** Gráfico de rosca. `children` aparece no centro. */
export function Donut({ slices, size = 136, stroke = 16, label, children }: { slices: Slice[]; size?: number; stroke?: number; label: string; children?: ReactNode }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const visible = slices.filter((s) => s.value > 0);
  const total = visible.reduce((a, s) => a + s.value, 0);
  const gap = visible.length > 1 ? 3 : 0; // um respiro entre as fatias
  let offset = 0;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} className="-rotate-90" role="img" aria-label={label}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-ink)" strokeWidth={stroke} />
        {total > 0 &&
          visible.map((s) => {
            const len = (s.value / total) * c;
            const el = (
              <circle
                key={s.label}
                cx={size / 2}
                cy={size / 2}
                r={r}
                fill="none"
                stroke={s.color}
                strokeWidth={stroke}
                strokeDasharray={`${Math.max(0, len - gap)} ${c - Math.max(0, len - gap)}`}
                strokeDashoffset={-offset}
                strokeLinecap="butt"
              />
            );
            offset += len;
            return el;
          })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  );
}

export type WeekBar = { label: string; value: number; open: boolean };

const BAR_COLORS = {
  hit: "from-teal to-teal/50",
  below: "from-info to-info/40",
  open: "from-gold to-gold/45",
} as const;

/** Barras por semana, com a linha da meta. Em HTML, para o texto continuar legível no celular. */
export function WeekBars({ bars, goal }: { bars: WeekBar[]; goal: number }) {
  const max = Math.max(goal, ...bars.map((b) => b.value), 1) * 1.12;
  const percent = (v: number) => `${(v / max) * 100}%`;
  const kind = (b: WeekBar) => (b.open ? "open" : b.value >= goal ? "hit" : "below");

  return (
    <div className="flex flex-1 flex-col">
      <p className="mb-6 flex items-center gap-2 text-xs text-gold">
        <span aria-hidden className="w-5 border-t-2 border-dashed border-gold" />
        meta da guilda: {goal}
      </p>
      <div className="relative min-h-48 flex-1 border-b border-line">
        <div aria-hidden className="absolute inset-x-0 border-t-2 border-dashed border-gold/70" style={{ bottom: percent(goal) }} />
        <ul className="absolute inset-0 flex items-end justify-around gap-2" aria-label="Pontos da guilda em cada semana do mês">
          {bars.map((b, i) => (
            <li key={`${b.label}-${i}`} className="relative flex h-full max-w-16 flex-1 items-end">
              <span className={`block min-h-0.5 w-full rounded-t-lg bg-gradient-to-b ${BAR_COLORS[kind(b)]}`} style={{ height: percent(b.value) }} />
              <span className="absolute inset-x-0 mb-1 text-center text-sm font-bold tabular-nums" style={{ bottom: percent(b.value) }}>
                <span className="rounded bg-panel px-1">{Math.round(b.value)}</span>
              </span>
              <span className="sr-only">
                Semana de {b.label}
                {b.open ? ", em andamento" : ""}
              </span>
            </li>
          ))}
        </ul>
      </div>
      <div aria-hidden className="mt-1.5 flex justify-around gap-2 text-center text-xs">
        {bars.map((b, i) => (
          <span key={`${b.label}-${i}`} className="max-w-16 flex-1">
            {b.label}
            {b.open && <span className="block text-[11px] leading-tight text-gold">em andamento</span>}
          </span>
        ))}
      </div>
    </div>
  );
}
