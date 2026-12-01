"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, Plus, RotateCw, Search, Trash2, Volume2, VolumeX, X } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Dialog } from "@/components/ui/Dialog";
import { PokemonImage } from "@/components/pokedex/PokemonImage";
import { TypeBadge } from "@/components/pokedex/TypeBadge";
import { typeInfo } from "@/config/pokemonTypes";
import { tierColors, tierLabel } from "@/config/tiers";
import { matchesQuery, type TeamOption } from "@/lib/customTeam";
import { easeOutCubic, formatChance, indexAt, planSpin, randomFloat } from "@/lib/roulette";
import { POKEMON_TYPES, TIERS, type PokemonType, type Tier } from "@/types/pokemon";
import { drawWheel, layoutFor, WHEEL_PX } from "./drawWheel";
import { confetti, createAudio, fanfare, tick } from "./effects";

const STORAGE_KEY = "pc:roleta";
const SOUND_KEY = "pc:roleta-som";
const PAGE = 48;
const BULBS = 28;

const chip = (active: boolean) =>
  `rounded-full border px-3 py-1 text-xs font-medium transition-colors ${active ? "border-gold bg-gold/10 text-gold" : "border-line bg-raised text-muted hover:border-gold/50 hover:text-fg"}`;

const STYLES = `
@keyframes roleta-blink { 0%, 49% { opacity: 1; } 50%, 100% { opacity: .3; } }
@keyframes roleta-pop { 0% { transform: scale(.4) rotate(-8deg); opacity: 0; } 70% { transform: scale(1.12) rotate(3deg); opacity: 1; } 100% { transform: scale(1) rotate(0); } }
.roleta-bulb { animation: roleta-blink 1.2s steps(1) infinite; }
.roleta-bulb:nth-child(even) { animation-delay: .6s; }
.roleta-fast .roleta-bulb { animation-duration: .28s; }
.roleta-fast .roleta-bulb:nth-child(even) { animation-delay: .14s; }
.roleta-pop { animation: roleta-pop .6s cubic-bezier(.2,.9,.3,1.2) both; }
@media (prefers-reduced-motion: reduce) { .roleta-bulb, .roleta-pop { animation: none !important; } }
`;

function TierDot({ tier }: { tier: TeamOption["tier"] }) {
  const key = tier ?? "undefined";
  return (
    <span className="flex items-center gap-1.5 text-xs text-muted">
      <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: tierColors[key] }} />
      {tierLabel(key)}
    </span>
  );
}

/* ---------- Escolha dos Pokémon (a janela fica aberta para adicionar vários) ---------- */

function Picker({ options, selected, onToggle, onAddMany, onDone }: { options: TeamOption[]; selected: Set<string>; onToggle: (id: string) => void; onAddMany: (ids: string[]) => void; onDone: () => void }) {
  const [query, setQuery] = useState("");
  const [form, setForm] = useState<"" | "shiny" | "normal">("");
  const [tier, setTier] = useState<Tier | "">("");
  const [type, setType] = useState<PokemonType | "">("");
  const [limit, setLimit] = useState(PAGE);

  const list = useMemo(
    () => options.filter((o) => matchesQuery(o, query) && (form === "" || (form === "shiny") === o.shiny) && (!tier || o.tier === tier) && (!type || o.original.includes(type))),
    [options, query, form, tier, type],
  );
  const tiersInList = useMemo(() => TIERS.filter((t) => options.some((o) => o.tier === t)), [options]);
  const missing = list.filter((o) => !selected.has(o.id));
  const reset = () => setLimit(PAGE);

  return (
    <div className="space-y-4 p-4 sm:p-6">
      <h2 className="pr-10 text-lg font-semibold">Escolher Pokémon para a roleta</h2>
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <span className="relative block min-w-56 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <input
            type="search"
            autoFocus
            value={query}
            onChange={(e) => { setQuery(e.target.value); reset(); }}
            placeholder="Ex.: Shiny Tauros ou sh tauros"
            aria-label="Buscar Pokémon"
            className="w-full rounded-lg border border-line bg-raised py-2.5 pl-9 pr-3 text-sm text-fg placeholder:text-muted"
          />
        </span>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Forma">
          {([["", "Todos"], ["shiny", "Shiny"], ["normal", "Normal"]] as const).map(([id, label]) => (
            <button key={id} type="button" className={chip(form === id)} aria-pressed={form === id} onClick={() => { setForm(id); reset(); }}>
              {label}
            </button>
          ))}
        </div>
        <select value={tier} onChange={(e) => { setTier(e.target.value as Tier | ""); reset(); }} aria-label="Tier" className="rounded-lg border border-line bg-raised px-3 py-2.5 text-sm text-fg">
          <option value="">Qualquer tier</option>
          {tiersInList.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <select value={type} onChange={(e) => { setType(e.target.value as PokemonType | ""); reset(); }} aria-label="Tipo" className="rounded-lg border border-line bg-raised px-3 py-2.5 text-sm text-fg">
          <option value="">Qualquer tipo</option>
          {POKEMON_TYPES.map((t) => <option key={t} value={t}>{typeInfo[t].label}</option>)}
        </select>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted">{list.length} Pokémon{query.trim() ? ` para “${query.trim()}”` : ""} · {selected.size} na roleta</p>
        <div className="flex items-center gap-3">
          {missing.length > 0 && (
            <button type="button" onClick={() => onAddMany(missing.map((o) => o.id))} className="text-sm text-gold hover:underline">
              Adicionar todos os {missing.length} da lista
            </button>
          )}
          <button type="button" onClick={onDone} className="rounded-lg bg-gold px-4 py-2 text-sm font-semibold text-ink hover:brightness-110">Concluir</button>
        </div>
      </div>

      {list.length === 0 ? (
        <p className="rounded-lg border border-line bg-raised p-4 text-sm text-muted">Nenhum Pokémon encontrado para essa busca.</p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {list.slice(0, limit).map((o) => {
            const on = selected.has(o.id);
            return (
              <li key={o.id}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => onToggle(o.id)}
                  className={`relative flex h-full w-full flex-col overflow-hidden rounded-xl border bg-raised text-left transition-colors hover:border-gold/60 ${on ? "border-gold" : "border-line"}`}
                >
                  {on && <span className="absolute right-2 top-2 z-10 grid size-6 place-items-center rounded-full bg-gold text-ink"><Check className="size-4" aria-hidden /></span>}
                  <PokemonImage key={o.image} src={o.image} alt={o.name} />
                  <div className="flex flex-1 flex-col gap-1.5 p-2.5">
                    <p className="text-sm font-semibold leading-snug">{o.name}</p>
                    <TierDot tier={o.tier} />
                    <div className="flex flex-wrap gap-1">{o.original.map((t) => <TypeBadge key={t} type={t} />)}</div>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {list.length > limit && (
        <button type="button" onClick={() => setLimit((n) => n + PAGE)} className="w-full rounded-lg border border-line bg-raised py-2.5 text-sm text-muted hover:border-gold/50 hover:text-fg">
          Mostrar mais ({list.length - limit})
        </button>
      )}
    </div>
  );
}

/* ---------- Resultado ---------- */

function Winner({ item, total, onClose, onAgain, onRemove }: { item: TeamOption; total: number; onClose: () => void; onAgain: () => void; onRemove: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!canvas.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    return confetti(canvas.current);
  }, []);
  return (
    <div className="p-6 text-center sm:p-8">
      {/* Dentro da janela para o confete ficar por cima do fundo escuro. */}
      <canvas ref={canvas} className="pointer-events-none fixed inset-0 z-50 size-full" aria-hidden />
      <p className="text-sm font-medium uppercase tracking-[0.25em] text-gold">Você vai caçar</p>
      <div className="roleta-pop mx-auto my-4 size-52 overflow-hidden rounded-2xl border border-gold/40 sm:size-60">
        <PokemonImage key={item.image} src={item.image} alt={item.name} />
      </div>
      <h2 className="text-3xl font-bold sm:text-4xl">{item.name}</h2>
      <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
        <TierDot tier={item.tier} />
        {item.original.map((t) => <TypeBadge key={t} type={t} />)}
      </div>
      <p className="mt-3 text-sm text-muted">Tinha {formatChance(total)} de chance, entre {total} Pokémon.</p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <button type="button" onClick={onAgain} className="inline-flex items-center gap-2 rounded-lg bg-gold px-5 py-2.5 text-sm font-semibold text-ink hover:brightness-110">
          <RotateCw className="size-4" aria-hidden /> Girar de novo
        </button>
        {total > 1 && (
          <button type="button" onClick={onRemove} className="rounded-lg border border-line bg-raised px-4 py-2.5 text-sm text-muted hover:border-gold/50 hover:text-fg">
            Tirar da roleta
          </button>
        )}
        <button type="button" onClick={onClose} className="rounded-lg border border-line bg-raised px-4 py-2.5 text-sm text-muted hover:border-gold/50 hover:text-fg">
          Fechar
        </button>
      </div>
    </div>
  );
}

/* ---------- Roleta ---------- */

export function Roulette({ options }: { options: TeamOption[] }) {
  const byId = useMemo(() => new Map(options.map((o) => [o.id, o])), [options]);
  const [ids, setIds] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState<TeamOption | null>(null);
  const [sound, setSound] = useState(true);
  const [imgTick, setImgTick] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wheelRef = useRef<HTMLDivElement>(null);
  const pointerRef = useRef<HTMLDivElement>(null);
  const rotation = useRef(0);
  const raf = useRef(0);
  const timer = useRef(0);
  const audio = useRef<AudioContext | null>(null);
  const images = useRef(new Map<string, HTMLImageElement>());
  const soundRef = useRef(sound);
  useEffect(() => { soundRef.current = sound; }, [sound]);

  const items = useMemo(() => ids.flatMap((id) => byId.get(id) ?? []), [ids, byId]);
  const n = items.length;
  const selected = useMemo(() => new Set(ids), [ids]);

  // Lista e preferência de som ficam salvas neste navegador.
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) setIds([...new Set(saved.split(","))].filter((id) => byId.has(id)));
      setSound(window.localStorage.getItem(SOUND_KEY) !== "off");
    } catch { /* sem acesso ao armazenamento */ }
    setLoaded(true);
  }, [byId]);
  useEffect(() => {
    if (!loaded) return;
    try {
      if (ids.length > 0) window.localStorage.setItem(STORAGE_KEY, ids.join(","));
      else window.localStorage.removeItem(STORAGE_KEY);
    } catch { /* sem acesso ao armazenamento */ }
  }, [loaded, ids]);

  useEffect(() => () => { cancelAnimationFrame(raf.current); window.clearTimeout(timer.current); void audio.current?.close(); }, []);

  // Imagens nas fatias só quando cabem (poucos Pokémon); com muitos, só as cores.
  useEffect(() => {
    if (layoutFor(n).sprite === null) return;
    let alive = true;
    for (const it of items) {
      if (!it.image || images.current.has(it.id)) continue;
      const img = new Image();
      img.referrerPolicy = "no-referrer";
      img.onload = () => { if (alive) { images.current.set(it.id, img); setImgTick((t) => t + 1); } };
      img.src = it.image;
    }
    return () => { alive = false; };
  }, [items, n]);

  useEffect(() => {
    if (canvasRef.current) drawWheel(canvasRef.current, items, images.current);
  }, [items, imgTick]);

  const toggle = useCallback((id: string) => setIds((old) => (old.includes(id) ? old.filter((x) => x !== id) : [...old, id])), []);
  const addMany = useCallback((add: string[]) => setIds((old) => [...old, ...add.filter((id) => !old.includes(id))]), []);

  const setSoundOn = (on: boolean) => {
    setSound(on);
    try { window.localStorage.setItem(SOUND_KEY, on ? "on" : "off"); } catch { /* sem acesso ao armazenamento */ }
  };

  const spin = () => {
    if (spinning || n < 2) return;
    setResult(null);
    if (soundRef.current && !audio.current) audio.current = createAudio();

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const start = rotation.current;
    const plan = planSpin(start, n);
    const delta = plan.finalRotation - start;
    const duration = reduced ? 2200 : 7500 + randomFloat() * 1800;
    const t0 = performance.now();
    let lastIndex = indexAt(start, n);
    let lastTick = 0;
    let kick = 0;
    setSpinning(true);

    const frame = (now: number) => {
      const t = Math.min(1, (now - t0) / duration);
      const r = start + delta * easeOutCubic(t);
      rotation.current = r;
      if (wheelRef.current) wheelRef.current.style.transform = `rotate(${r}deg)`;

      // O ponteiro dá um tranco (e um "toc") a cada divisória que passa.
      const index = indexAt(r, n);
      if (index !== lastIndex) {
        lastIndex = index;
        kick = 1;
        if (soundRef.current && audio.current && now - lastTick > 45) {
          tick(audio.current);
          lastTick = now;
        }
      }
      kick *= 0.84;
      if (pointerRef.current) pointerRef.current.style.transform = `translateX(-50%) rotate(${(reduced ? 0 : -kick * 26).toFixed(2)}deg)`;

      if (t < 1) {
        raf.current = requestAnimationFrame(frame);
        return;
      }
      rotation.current = r % 360;
      if (wheelRef.current) wheelRef.current.style.transform = `rotate(${rotation.current}deg)`;
      setSpinning(false);
      if (soundRef.current && audio.current) fanfare(audio.current);
      timer.current = window.setTimeout(() => setResult(items[plan.winner] ?? null), 650);
    };
    raf.current = requestAnimationFrame(frame);
  };

  const bulbs = useMemo(
    () =>
      Array.from({ length: BULBS }, (_, i) => {
        const a = (i / BULBS) * Math.PI * 2 - Math.PI / 2;
        return { left: 50 + 47.2 * Math.cos(a), top: 50 + 47.2 * Math.sin(a) };
      }),
    [],
  );

  const canSpin = n >= 2 && !spinning;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
      <style>{STYLES}</style>

      <Card>
        <div className={`relative mx-auto aspect-square w-full max-w-[34rem] ${spinning ? "roleta-fast" : ""}`}>
          <div className="absolute inset-0 rounded-full bg-gradient-to-b from-amber-300 via-gold to-amber-700 shadow-[0_0_40px_rgba(242,184,75,0.25)]" />
          {bulbs.map((b, i) => (
            <span key={i} aria-hidden className="roleta-bulb absolute z-10 size-[2.4%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-amber-50 shadow-[0_0_8px_2px_rgba(255,226,140,0.9)]" style={{ left: `${b.left}%`, top: `${b.top}%` }} />
          ))}
          <div className="absolute inset-[5.5%] overflow-hidden rounded-full bg-ink ring-4 ring-black/50">
            <div ref={wheelRef} className="size-full will-change-transform">
              <canvas ref={canvasRef} width={WHEEL_PX} height={WHEEL_PX} className="size-full" aria-hidden />
            </div>
          </div>
          {n === 0 && <p className="absolute left-1/2 top-[64%] z-10 w-3/5 -translate-x-1/2 text-center text-sm text-muted">Adicione Pokémon para montar a roleta</p>}

          {/* Ponteiro */}
          <div ref={pointerRef} className="absolute left-1/2 top-[-1.5%] z-20 w-[9%] origin-top" style={{ transform: "translateX(-50%)" }} aria-hidden>
            <svg viewBox="0 0 40 56" className="w-full drop-shadow-[0_3px_4px_rgba(0,0,0,0.6)]">
              <path d="M20 55 L4 16 A18 18 0 1 1 36 16 Z" fill="#ff3b3b" stroke="#ffffff" strokeWidth="3" strokeLinejoin="round" />
              <circle cx="20" cy="17" r="5" fill="#ffffff" />
            </svg>
          </div>

          {/* Centro */}
          <button
            type="button"
            onClick={spin}
            disabled={!canSpin}
            aria-label="Girar a roleta"
            className="absolute left-1/2 top-1/2 z-20 grid size-[24%] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-4 border-white bg-gradient-to-b from-red-400 to-red-700 text-[clamp(0.7rem,2.6vw,1.1rem)] font-extrabold tracking-wide text-white shadow-[0_4px_14px_rgba(0,0,0,0.55)] transition-transform enabled:hover:scale-105 enabled:active:scale-95 disabled:opacity-70"
          >
            {spinning ? "..." : "GIRAR"}
          </button>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={spin}
            disabled={!canSpin}
            className="inline-flex items-center gap-2 rounded-lg bg-gold px-6 py-3 text-base font-semibold text-ink transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RotateCw className={`size-5 ${spinning ? "animate-spin" : ""}`} aria-hidden /> {spinning ? "Girando..." : "Girar roleta"}
          </button>
          <button
            type="button"
            onClick={() => setSoundOn(!sound)}
            aria-pressed={sound}
            aria-label={sound ? "Desligar o som" : "Ligar o som"}
            className="grid size-11 place-items-center rounded-lg border border-line bg-raised text-muted hover:border-gold/50 hover:text-fg"
          >
            {sound ? <Volume2 className="size-5" aria-hidden /> : <VolumeX className="size-5" aria-hidden />}
          </button>
        </div>
        {n === 1 && <p className="mt-3 text-center text-sm text-muted">Coloque pelo menos 2 Pokémon para girar.</p>}
        <p className="sr-only" aria-live="polite">{result ? `Resultado: ${result.name}` : ""}</p>
      </Card>

      <Card>
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-lg font-semibold">Na roleta <Badge tone={n > 0 ? "teal" : "muted"}>{n}</Badge></h2>
          {n > 0 && (
            <button type="button" disabled={spinning} onClick={() => setIds([])} className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-gold disabled:opacity-50">
              <Trash2 className="size-4" aria-hidden /> Limpar
            </button>
          )}
        </div>

        <div className="mb-4 rounded-lg border border-line bg-raised p-3">
          <p className="text-xs uppercase tracking-wide text-muted">Chance de cada Pokémon</p>
          <p className="text-2xl font-bold text-gold">{n > 0 ? formatChance(n) : "—"}</p>
          {n > 1 && <p className="text-xs text-muted">Todos iguais: 100% ÷ {n}.</p>}
        </div>

        <button type="button" disabled={spinning} onClick={() => setPickerOpen(true)} className="mb-4 flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-gold/50 py-3 text-sm font-medium text-gold hover:bg-gold/5 disabled:opacity-50">
          <Plus className="size-4" aria-hidden /> Adicionar Pokémon
        </button>

        {n === 0 ? (
          <p className="text-sm text-muted">Adicione os Pokémon que você consegue caçar e gire para a sorte decidir. Não tem limite de quantidade, e a chance se divide igual entre todos.</p>
        ) : (
          <ul className="max-h-[26rem] space-y-1.5 overflow-y-auto pr-1">
            {items.map((it) => (
              <li key={it.id} className="flex items-center gap-3 rounded-lg border border-line bg-raised p-1.5 pr-2">
                {it.image ? (
                  // eslint-disable-next-line @next/next/no-img-element -- fonte externa configurável; evita o otimizador de imagens
                  <img src={it.image} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" className="size-10 shrink-0 object-contain" />
                ) : (
                  <span className="size-10 shrink-0" />
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{it.name}</span>
                  <TierDot tier={it.tier} />
                </span>
                <button type="button" disabled={spinning} onClick={() => toggle(it.id)} aria-label={`Tirar ${it.name} da roleta`} className="grid size-8 shrink-0 place-items-center rounded-lg text-muted hover:text-fg disabled:opacity-50">
                  <X className="size-4" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Dialog open={pickerOpen} onClose={() => setPickerOpen(false)} title="Escolher Pokémon para a roleta" size="wide">
        <Picker options={options} selected={selected} onToggle={toggle} onAddMany={addMany} onDone={() => setPickerOpen(false)} />
      </Dialog>

      <Dialog open={result !== null} onClose={() => setResult(null)} title="Resultado da roleta">
        {result && (
          <Winner
            item={result}
            total={n}
            onClose={() => setResult(null)}
            onAgain={spin}
            onRemove={() => { toggle(result.id); setResult(null); }}
          />
        )}
      </Dialog>
    </div>
  );
}
