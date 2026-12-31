"use client";

import { useEffect, useState } from "react";
import { DEFAULT_DIRECTION, RANGE_KEYS, SORT_KEYS, emptyMemberFilters, type Direction, type MemberFilters, type SortKey } from "@/lib/guild/memberFilters";

const KEY = "pokemon-companion:filtros-guilda";

type State = { filters: MemberFilters; sort: SortKey; direction: Direction };

const initial = (): State => ({ filters: emptyMemberFilters(), sort: "rank", direction: "asc" });

/** Lê o que foi guardado, descartando o que não tiver o formato esperado. */
function restore(text: string | null): State | null {
  try {
    const data = JSON.parse(text ?? "null") as Partial<State> | null;
    if (!data?.filters) return null;
    const base = emptyMemberFilters();
    const saved = data.filters;
    const strings = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);
    for (const key of RANGE_KEYS) {
      const range = saved.ranges?.[key];
      if (typeof range?.min === "string" && typeof range.max === "string") base.ranges[key] = { min: range.min, max: range.max };
    }
    return {
      filters: {
        ...base,
        query: typeof saved.query === "string" ? saved.query : "",
        ranks: strings(saved.ranks),
        statuses: strings(saved.statuses) as MemberFilters["statuses"],
        newOnly: saved.newOnly === true,
      },
      sort: SORT_KEYS.includes(data.sort as SortKey) ? (data.sort as SortKey) : "rank",
      direction: data.direction === "desc" ? "desc" : "asc",
    };
  } catch {
    return null;
  }
}

/** Filtros e ordenação, mantidos enquanto a aba do navegador estiver aberta (sessionStorage). */
export function useMemberFilters() {
  const [state, setState] = useState<State>(initial);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const saved = restore(window.sessionStorage.getItem(KEY));
      if (saved) setState(saved);
    } catch {
      // armazenamento bloqueado: os filtros só não são lembrados
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      window.sessionStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      // idem
    }
  }, [state, loaded]);

  return {
    ...state,
    update: (patch: Partial<MemberFilters>) => setState((s) => ({ ...s, filters: { ...s.filters, ...patch } })),
    replace: (filters: MemberFilters) => setState((s) => ({ ...s, filters })),
    setSort: (sort: SortKey) => setState((s) => ({ ...s, sort, direction: DEFAULT_DIRECTION[sort] })),
    toggleDirection: () => setState((s) => ({ ...s, direction: s.direction === "asc" ? "desc" : "asc" })),
  };
}
