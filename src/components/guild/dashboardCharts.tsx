"use client";

/** Peças básicas dos gráficos: rosca, tooltip, seletor e legenda. Sem biblioteca externa. */
import { useCallback, useEffect, useState, type FocusEvent, type PointerEvent, type ReactNode } from "react";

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

type Tip = { x: number; y: number; content: ReactNode };

/**
 * Tooltip que aparece ao passar o mouse, focar pelo teclado ou tocar.
 * Uso: `<button {...bind(<>texto</>)}>` e `{tooltip}` uma vez no gráfico.
 */
export function useTooltip() {
  const [tip, setTip] = useState<Tip | null>(null);

  const bind = useCallback((content: ReactNode) => {
    const show = (e: PointerEvent<HTMLElement> | FocusEvent<HTMLElement>) => {
      const box = e.currentTarget.getBoundingClientRect();
      // Nunca deixa o balão sair pelos lados da tela.
      const half = Math.min(112, window.innerWidth / 2 - 8);
      const x = Math.min(window.innerWidth - half - 8, Math.max(half + 8, box.left + box.width / 2));
      setTip({ x, y: box.top, content });
    };
    return { onPointerEnter: show, onFocus: show, onPointerLeave: () => setTip(null), onBlur: () => setTip(null) };
  }, []);

  useEffect(() => {
    if (!tip) return;
    const hide = () => setTip(null);
    window.addEventListener("scroll", hide, true);
    return () => window.removeEventListener("scroll", hide, true);
  }, [tip]);

  const below = tip !== null && tip.y < 160; // sem espaço em cima: abre para baixo
  const tooltip = tip && (
    <div
      role="tooltip"
      className={`pointer-events-none fixed z-50 w-56 -translate-x-1/2 rounded-xl border border-line-strong bg-raised px-3 py-2 text-xs shadow-pop ${below ? "translate-y-10" : "-translate-y-[calc(100%+0.5rem)]"}`}
      style={{ left: tip.x, top: tip.y }}
    >
      {tip.content}
    </div>
  );

  return { bind, tooltip };
}

/** Linha "nome ... valor" dentro do tooltip e dos detalhes. */
export function TipRow({ label, value, color }: { label: string; value: ReactNode; color?: string }) {
  return (
    <span className="flex items-center justify-between gap-3 py-0.5">
      <span className="flex items-center gap-1.5 text-muted">
        {color && <span aria-hidden className="size-2 rounded-full" style={{ background: color }} />}
        {label}
      </span>
      <b className="tabular-nums text-fg">{value}</b>
    </span>
  );
}

/** Seletor de poucas opções (período, métrica...). */
export function Toggle<T extends string>({ label, options, value, onChange }: { label: string; options: readonly { id: T; label: string }[]; value: T; onChange: (id: T) => void }) {
  return (
    <div role="group" aria-label={label} className="inline-flex flex-wrap gap-1 rounded-lg border border-line bg-sunken p-1">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={value === o.id}
          onClick={() => onChange(o.id)}
          className={`min-h-8 rounded-md px-3 text-xs font-semibold transition-colors ${value === o.id ? "bg-raised text-gold ring-1 ring-gold/40" : "text-muted hover:text-fg"}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Legend({ items }: { items: { label: string; color: string; line?: boolean }[] }) {
  return (
    <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
      {items.map((i) => (
        <li key={i.label} className="flex items-center gap-1.5">
          <span aria-hidden className={i.line ? "w-4 border-t-2 border-dashed" : "size-2.5 rounded-full"} style={i.line ? { borderColor: i.color } : { background: i.color }} />
          {i.label}
        </li>
      ))}
    </ul>
  );
}
