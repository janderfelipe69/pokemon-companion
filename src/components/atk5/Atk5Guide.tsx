"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Clock, Gem, SearchX, Star, Swords, Target, TrendingUp, Zap, Footprints, RotateCcw, Info } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { FilterChip } from "@/components/ui/FilterChip";
import { ResultsBar, type ActiveFilter } from "@/components/ui/ResultsBar";
import { SearchField } from "@/components/ui/SearchField";
import { ENTRIES, GUIDE_META as G, TIERS, type TierKey } from "@/data/atk5Guide";

const STORE = "atk5-guide-progress-v1";
type Filter = "shard" | "instance" | "shiny";

const FILTERS: { key: Filter; label: string; icon: typeof Gem }[] = [
  { key: "shard", label: "Arcane Shard", icon: Gem },
  { key: "instance", label: "Instância", icon: Swords },
  { key: "shiny", label: "Vale o Shiny", icon: Star },
];

export function Atk5Guide() {
  const [done, setDone] = useState<Record<string, { c?: boolean; s?: boolean }>>({});
  const [ready, setReady] = useState(false);
  const [tier, setTier] = useState<TierKey | "all">("all");
  const [flags, setFlags] = useState<Filter[]>([]);
  const [q, setQ] = useState("");
  const [hideDone, setHideDone] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORE);
      if (raw) setDone(JSON.parse(raw));
    } catch {}
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(STORE, JSON.stringify(done)); } catch {}
  }, [done, ready]);

  const toggle = (id: string, k: "c" | "s") =>
    setDone((d) => {
      const cur = d[id] ?? {};
      const next = { ...cur, [k]: !cur[k] };
      if (k === "s" && next.s) next.c = true; // shiny exige o pokelog completo
      if (k === "c" && !next.c) next.s = false;
      return { ...d, [id]: next };
    });

  // Pontos por linha: cada linha pode agrupar vários Pokémon, então a pontuação
  // vem do total do guia (166 pokelogs) distribuído pelo nº de nomes na linha.
  const weight = (name: string) => name.split("+").length;
  const myPoints = useMemo(() => {
    let p = 0;
    for (const e of ENTRIES) {
      const d = done[e.id];
      if (!d?.c) continue;
      p += weight(e.name) * (G.pointsComplete + (d.s ? G.pointsShiny : 0));
    }
    return p;
  }, [done]);
  const doneCount = ENTRIES.filter((e) => done[e.id]?.c).length;
  const pct = Math.min(100, (myPoints / G.goal) * 100);

  const list = ENTRIES.filter((e) => {
    if (tier !== "all" && e.tier !== tier) return false;
    if (q && !e.name.toLowerCase().includes(q.toLowerCase())) return false;
    if (flags.includes("shard") && !e.shard) return false;
    if (flags.includes("instance") && !e.instance) return false;
    if (flags.includes("shiny") && !e.shiny) return false;
    if (hideDone && done[e.id]?.c) return false;
    return true;
  });

  const clear = () => {
    setQ("");
    setTier("all");
    setFlags([]);
    setHideDone(false);
  };
  const active: ActiveFilter[] = [
    ...(q ? [{ key: "q", label: `Pokémon: ${q}`, remove: () => setQ("") }] : []),
    ...(tier !== "all" ? [{ key: "tier", label: TIERS.find((t) => t.key === tier)!.label, remove: () => setTier("all") }] : []),
    ...flags.map((f) => ({ key: f, label: FILTERS.find((x) => x.key === f)!.label, remove: () => setFlags((list) => list.filter((x) => x !== f)) })),
    ...(hideDone ? [{ key: "done", label: "Sem os concluídos", remove: () => setHideDone(false) }] : []),
  ];

  return (
    <div className="space-y-8">
      {/* Resumo */}
      <section className="grid gap-4 sm:grid-cols-3">
        <Card>
          <Target className="size-5 text-gold" aria-hidden />
          <p className="mt-3 text-3xl font-semibold tabular-nums">{G.goal.toLocaleString("pt-BR")}</p>
          <p className="text-sm text-muted">Meta para ATK 5 (10% Attack)</p>
        </Card>
        <Card>
          <TrendingUp className="size-5 text-teal" aria-hidden />
          <p className="mt-3 text-3xl font-semibold tabular-nums">{G.total.toLocaleString("pt-BR")}</p>
          <p className="text-sm text-muted">Total da rota · {G.pokelogs} pokelogs</p>
        </Card>
        <Card className="border-teal/40">
          <Check className="size-5 text-teal" aria-hidden />
          <p className="mt-3 text-3xl font-semibold tabular-nums text-teal">+{G.total - G.goal}</p>
          <p className="text-sm text-muted">Margem de segurança</p>
        </Card>
      </section>

      {/* Pontuação + tiers */}
      <section className="grid gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-2">
          <h2 className="font-medium">Sistema de pontuação</h2>
          <ul className="mt-4 space-y-2 text-sm">
            <li className="flex justify-between rounded-lg bg-raised px-3 py-2"><span>Pokelog completo</span><b className="text-gold">10 pts</b></li>
            <li className="flex justify-between rounded-lg bg-raised px-3 py-2"><span>Primeiro Shiny</span><b className="text-gold">+2 pts</b></li>
            <li className="flex justify-between rounded-lg border border-gold/40 bg-gold/10 px-3 py-2"><span>Total por pokelog</span><b className="text-gold">12 pts</b></li>
          </ul>
        </Card>
        <Card className="lg:col-span-3">
          <h2 className="font-medium">Pontos por categoria</h2>
          <div className="mt-4 space-y-3">
            {TIERS.map((t) => (
              <div key={t.key}>
                <div className="flex justify-between text-sm">
                  <span className={t.tone}>{t.label} <span className="text-muted">· {t.count} pokelogs</span></span>
                  <b className="tabular-nums">{t.points} pts</b>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-raised">
                  <div className="h-full rounded-full bg-gradient-to-r from-gold to-teal" style={{ width: `${(t.points / G.total) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </section>

      {/* Recomendações */}
      <section className="grid gap-4 md:grid-cols-3">
        <Card>
          <Zap className="size-5 text-gold" aria-hidden />
          <h3 className="mt-3 font-medium">Boosts</h3>
          <p className="mt-1 text-sm text-muted">Use sempre o <b className="text-fg">Pokelog Boost</b>. Recomendado <b className="text-fg">100% Shiny Buff</b> ou superior.</p>
        </Card>
        <Card>
          <Star className="size-5 text-gold" aria-hidden />
          <h3 className="mt-3 font-medium">Shiny</h3>
          <p className="mt-1 text-sm text-muted">Faça pelo menos o <b className="text-fg">primeiro Shiny</b> de cada pokelog para garantir os +2 pontos extras.</p>
        </Card>
        <Card>
          <Footprints className="size-5 text-gold" aria-hidden />
          <h3 className="mt-3 font-medium">Mobilidade</h3>
          <p className="mt-1 text-sm text-muted">Medalha de Character Speed e, se possível: Alakazam, Shiny Umbreon, Luxray e Shiny Rapidash.</p>
        </Card>
      </section>
      <Card className="flex gap-3 border-teal/30 bg-teal/5">
        <Gem className="mt-0.5 size-5 shrink-0 text-teal" aria-hidden />
        <p className="text-sm text-muted"><b className="text-fg">Dica:</b> priorize rotas com Arcane Shards. Além de avançar o pokelog principal, elas normalmente permitem progresso simultâneo em outros pokelogs.</p>
      </Card>

      {/* Meu progresso */}
      <Card>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-medium">Meu progresso</h2>
            <p className="text-sm text-muted">Marque abaixo o que já concluiu. Fica salvo neste navegador.</p>
          </div>
          <div className="text-right">
            <p className="text-2xl font-semibold tabular-nums"><span className="text-gold">{myPoints}</span> <span className="text-base text-muted">/ {G.goal} pts</span></p>
            <p className="text-xs text-muted">{doneCount} de {ENTRIES.length} linhas concluídas</p>
          </div>
        </div>
        <div className="relative mt-4 h-3 overflow-hidden rounded-full bg-raised" role="progressbar" aria-label="Progresso até a meta do ATK 5" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full rounded-full bg-gradient-to-r from-gold to-teal transition-all" style={{ width: `${pct}%` }} />
        </div>
        {myPoints >= G.goal && <p className="mt-3 text-sm font-medium text-teal">🎉 Meta do ATK 5 atingida!</p>}
        <button onClick={() => confirm("Zerar todo o progresso?") && setDone({})} className="mt-3 inline-flex items-center gap-1.5 text-xs text-muted hover:text-fg">
          <RotateCcw className="size-3.5" aria-hidden /> Zerar progresso
        </button>
      </Card>

      {/* Filtros */}
      <section className="space-y-4">
        <div className="space-y-3 rounded-2xl border border-line bg-panel p-4 shadow-card">
          <div className="flex flex-wrap items-end gap-3">
            <SearchField className="min-w-52 flex-1" label="Buscar Pokémon" placeholder="Nome do Pokémon" value={q} onChange={setQ} />
            <label className="flex min-h-11 items-center gap-2 text-sm text-muted">
              <input type="checkbox" checked={hideDone} onChange={(e) => setHideDone(e.target.checked)} className="size-4 accent-[#f2b84b]" /> Ocultar concluídos
            </label>
          </div>
          <div className="flex flex-wrap gap-2">
            {([{ key: "all", label: "Todos" }, ...TIERS] as { key: TierKey | "all"; label: string }[]).map((t) => (
              <FilterChip key={t.key} pressed={tier === t.key} onClick={() => setTier(t.key)}>
                {t.label}
              </FilterChip>
            ))}
            <span className="mx-1 hidden w-px bg-line sm:block" />
            {FILTERS.map(({ key, label, icon: Icon }) => {
              const on = flags.includes(key);
              return (
                <FilterChip key={key} pressed={on} onClick={() => setFlags((f) => (on ? f.filter((x) => x !== key) : [...f, key]))}>
                  <Icon className="size-3.5" aria-hidden /> {label}
                </FilterChip>
              );
            })}
          </div>
        </div>
        <ResultsBar shown={list.length} total={ENTRIES.length} noun="linhas do guia" active={active} onClear={clear} />

        {list.length === 0 ? (
          <EmptyState icon={SearchX} title="Nenhum pokelog com esses filtros" description="Remova algum filtro para ver mais linhas do guia." action={<Button onClick={clear}>Limpar filtros</Button>} />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {list.map((e) => {
              const d = done[e.id] ?? {};
              return (
                <div key={e.id} className={`rounded-xl border p-4 transition ${d.c ? "border-teal/40 bg-teal/5" : "border-line bg-panel"}`}>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className={`font-medium leading-snug ${d.c ? "text-teal" : ""}`}>{e.name}</h3>
                    <span className="shrink-0 text-xs text-muted">{TIERS.find((t) => t.key === e.tier)?.label}</span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {e.shard && <Badge tone="teal"><Gem className="mr-1 size-3" aria-hidden />Shard</Badge>}
                    {e.instance && <Badge tone="gold"><Swords className="mr-1 size-3" aria-hidden />Instância</Badge>}
                    {e.shiny && <Badge tone="gold"><Star className="mr-1 size-3" aria-hidden />Shiny vale a pena</Badge>}
                    {e.time && <Badge><Clock className="mr-1 size-3" aria-hidden />{e.time}</Badge>}
                  </div>
                  {e.note && <p className="mt-2 flex gap-1.5 text-xs text-muted"><Info className="mt-0.5 size-3 shrink-0" aria-hidden />{e.note}</p>}
                  <div className="mt-3 flex gap-2 border-t border-line pt-3">
                    <button onClick={() => toggle(e.id, "c")} aria-pressed={!!d.c}
                      className={`flex-1 rounded-lg border px-2 py-1.5 text-xs font-medium ${d.c ? "border-teal bg-teal/20 text-teal" : "border-line text-muted hover:text-fg"}`}>
                      {d.c ? "✓ Completo" : "Completo"}
                    </button>
                    <button onClick={() => toggle(e.id, "s")} aria-pressed={!!d.s}
                      className={`flex-1 rounded-lg border px-2 py-1.5 text-xs font-medium ${d.s ? "border-gold bg-gold/20 text-gold" : "border-line text-muted hover:text-fg"}`}>
                      {d.s ? "★ Shiny" : "Shiny"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <Card className="text-sm text-muted">
        <b className="text-fg">Legenda:</b> 💎 Arcane Shard · ⚔️ Instância · ⭐ Vale concluir o Shiny · ⏱️ Tempo médio. Os tempos foram medidos pelo autor e podem variar conforme personagem, rota e eficiência da hunt.
        <p className="mt-2">Guia por <b className="text-fg">{G.author}</b> · Servidor {G.server} · Guild {G.guild}</p>
      </Card>
    </div>
  );
}
