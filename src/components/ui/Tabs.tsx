import type { KeyboardEvent } from "react";

type TabsProps<T extends string> = {
  label: string;
  items: readonly { id: T; label: string }[];
  value: T;
  onChange: (id: T) => void;
  /** Liga cada aba ao painel `${idPrefix}-panel-${id}`. */
  idPrefix?: string;
};

/** Setas, Home e End trocam de aba, como o leitor de tela espera de um "tablist". */
function onArrow(event: KeyboardEvent<HTMLDivElement>) {
  const tabs = [...event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
  const current = tabs.indexOf(document.activeElement as HTMLButtonElement);
  if (current < 0) return;
  const next = { ArrowRight: current + 1, ArrowLeft: current - 1, Home: 0, End: tabs.length - 1 }[event.key];
  if (next === undefined) return;
  event.preventDefault();
  const tab = tabs[(next + tabs.length) % tabs.length]!;
  tab.focus();
  tab.click();
}

/** Abas em formato de controle segmentado. */
export function Tabs<T extends string>({ label, items, value, onChange, idPrefix }: TabsProps<T>) {
  return (
    <div role="tablist" aria-label={label} onKeyDown={onArrow} className="inline-flex max-w-full flex-wrap gap-1 rounded-xl border border-line bg-sunken p-1">
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          role="tab"
          id={idPrefix ? `${idPrefix}-tab-${item.id}` : undefined}
          aria-controls={idPrefix ? `${idPrefix}-panel-${item.id}` : undefined}
          aria-selected={value === item.id}
          tabIndex={value === item.id ? 0 : -1}
          onClick={() => onChange(item.id)}
          className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${value === item.id ? "bg-gold text-ink" : "text-muted hover:bg-raised hover:text-fg"}`}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}
