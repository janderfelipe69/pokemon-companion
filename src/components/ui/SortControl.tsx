import { useId } from "react";
import { ArrowDownWideNarrow, ArrowUpNarrowWide } from "lucide-react";
import { Button } from "./Button";
import { fieldClass, fieldLabelClass } from "./field";

export type Direction = "asc" | "desc";

type Props<T extends string> = {
  options: readonly { id: T; label: string }[];
  value: T;
  direction: Direction;
  onChange: (value: T) => void;
  onToggleDirection: () => void;
};

/** "Ordenar por" + botão de sentido, igual em todas as listas. */
export function SortControl<T extends string>({ options, value, direction, onChange, onToggleDirection }: Props<T>) {
  const Icon = direction === "asc" ? ArrowUpNarrowWide : ArrowDownWideNarrow;
  const label = direction === "asc" ? "Crescente" : "Decrescente";
  const id = useId();
  return (
    <div className="min-w-0">
      <label className={fieldLabelClass} htmlFor={id}>
        Ordenar por
      </label>
      <div className="flex gap-2">
        <select id={id} value={value} onChange={(e) => onChange(e.target.value as T)} className={`${fieldClass} min-w-0 flex-1`}>
          {options.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
            </option>
          ))}
        </select>
        <Button className="min-h-11 shrink-0" onClick={onToggleDirection} title={`Ordem ${label.toLowerCase()}. Clique para inverter.`} aria-label={`Ordem ${label.toLowerCase()}. Inverter.`}>
          <Icon className="size-4" aria-hidden />
          <span className="hidden sm:inline">{label}</span>
        </Button>
      </div>
    </div>
  );
}
