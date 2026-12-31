import type { ReactNode } from "react";

type FilterChipProps = {
  pressed: boolean;
  onClick: () => void;
  children: ReactNode;
  count?: number;
  /** Bolinha colorida (para status). */
  dot?: string;
};

export function FilterChip({ pressed, onClick, children, count, dot }: FilterChipProps) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={`inline-flex min-h-9 items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${
        pressed ? "border-gold bg-gold/15 text-gold" : "border-line bg-panel text-muted hover:border-line-strong hover:text-fg"
      }`}
    >
      {dot && <span aria-hidden className="size-2.5 rounded-full" style={{ background: dot }} />}
      {children}
      {count !== undefined && <span className="rounded-full bg-ink/70 px-1.5 text-xs font-semibold tabular-nums">{count}</span>}
    </button>
  );
}
