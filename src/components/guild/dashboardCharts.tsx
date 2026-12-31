import { useId, type ReactNode } from "react";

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
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#1b2133" strokeWidth={stroke} />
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

const GRADIENTS = {
  hit: ["#43d0b4", "#1d8b79"],
  below: ["#6aa8ff", "#3a66c9"],
  open: ["#f6c565", "#c4871a"],
} as const;

/** Barras por semana, com a linha da meta. */
export function WeekBars({ bars, goal }: { bars: WeekBar[]; goal: number }) {
  const uid = useId().replace(/:/g, "");
  const W = 560;
  const H = 240;
  const padX = 14;
  const padTop = 30;
  const padBottom = 46;
  const base = H - padBottom;
  const max = Math.max(goal, ...bars.map((b) => b.value), 1) * 1.12;
  const step = (W - padX * 2) / Math.max(1, bars.length);
  const bw = Math.min(70, step * 0.62);
  const y = (v: number) => padTop + (base - padTop) * (1 - v / max);
  const kind = (b: WeekBar) => (b.open ? "open" : b.value >= goal ? "hit" : "below");

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Pontos da guilda em cada semana do mês">
      <defs>
        {(Object.keys(GRADIENTS) as (keyof typeof GRADIENTS)[]).map((k) => (
          <linearGradient key={k} id={`${uid}-${k}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={GRADIENTS[k][0]} />
            <stop offset="100%" stopColor={GRADIENTS[k][1]} />
          </linearGradient>
        ))}
      </defs>
      <line x1={padX} x2={W - padX} y1={base} y2={base} stroke="#262d42" />
      <line x1={padX} x2={W - padX} y1={y(goal)} y2={y(goal)} stroke="#f2b84b" strokeWidth={1.5} strokeDasharray="6 5" opacity={0.8} />
      <text x={W - padX} y={y(goal) - 6} textAnchor="end" fontSize={12} fill="#f2b84b">
        meta da guilda: {goal}
      </text>
      {bars.map((b, i) => {
        const x = padX + step * i + (step - bw) / 2;
        const top = y(b.value);
        return (
          <g key={`${b.label}-${i}`}>
            <rect x={x} y={top} width={bw} height={Math.max(2, base - top)} rx={9} fill={`url(#${uid}-${kind(b)})`} />
            <text x={x + bw / 2} y={top - 8} textAnchor="middle" fontSize={14} fontWeight={700} fill="#e8ebf3">
              {Math.round(b.value)}
            </text>
            <text x={x + bw / 2} y={base + 18} textAnchor="middle" fontSize={13} fill="#c4cadb">
              {b.label}
            </text>
            {b.open && (
              <text x={x + bw / 2} y={base + 35} textAnchor="middle" fontSize={11} fill="#f2b84b">
                em andamento
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
