import type { ReactNode } from "react";
import { X } from "lucide-react";
import { Button } from "./Button";

export type ActiveFilter = { key: string; label: string; remove: () => void };

type Props = {
  shown: number;
  total: number;
  /** Ex.: "Pokémon", "itens". */
  noun: string;
  active?: ActiveFilter[];
  onClear?: () => void;
  /** Controles à direita (ex.: cards ou tabela). */
  children?: ReactNode;
};

/** Contador de resultados, filtros ativos (cada um com seu "x") e limpar tudo. */
export function ResultsBar({ shown, total, noun, active = [], onClear, children }: Props) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <p className="mr-1 text-sm text-muted" role="status">
        <b className="tabular-nums text-fg">{shown.toLocaleString("pt-BR")}</b> de {total.toLocaleString("pt-BR")} {noun}
      </p>
      {active.map((a) => (
        <button key={a.key} type="button" onClick={a.remove} aria-label={`Remover filtro ${a.label}`} className="inline-flex min-h-8 max-w-full items-center gap-1.5 rounded-full border border-gold/60 bg-gold/10 px-3 py-1 text-left text-xs font-medium text-gold hover:bg-gold/20">
          <span className="min-w-0 break-words">{a.label}</span>
          <X className="size-3.5 shrink-0" aria-hidden />
        </button>
      ))}
      {active.length > 0 && onClear && (
        <Button variant="ghost" size="sm" onClick={onClear}>
          Limpar tudo
        </Button>
      )}
      {children && <div className="ml-auto">{children}</div>}
    </div>
  );
}
