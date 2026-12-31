import type { ReactNode } from "react";

/** Painel que agrupa busca e selects. `className` define as colunas. */
export function FilterBar({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`grid gap-4 rounded-2xl border border-line bg-panel p-4 shadow-card sm:p-5 ${className}`}>{children}</div>;
}
