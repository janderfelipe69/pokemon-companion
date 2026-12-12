"use client";

import { useState, type ReactNode } from "react";
import { Cherry, CircleCheck, CircleX, ChevronDown, Lightbulb, Minus, Shield, TriangleAlert } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { fmtK, fmtNum, fmtSignedK } from "@/lib/damageTest/format";
import { dropsFor, effectsOf, ESTIMATED_HAZARDS, HAZARDS, precisionFor, requiredDamage } from "@/lib/damageTest/hazards";
import { BRUTE_BERRY_PCT, MODES, pokebarOrder, type Analysis, type Hint, type Mode, type ModeAnalysis, type Plan } from "@/lib/damageTest/solver";
import type { DexOption } from "@/lib/damageTest/search";
import { PokemonThumb } from "./PokemonThumb";
import { badText, okText, td, th } from "./ui";

export type CompareCell = { kind: "count" | "lure" } | { kind: "ok"; hazard: number | null };
/** `small` é null quando esse time não tem nenhum dano de small combo preenchido. */
export type CompareRow = { name: string; current: boolean; full: CompareCell[]; small: CompareCell[] | null };
/** O small combo precisa do dano small de pelo menos um Pokémon; quem não tem usa o dano do full (`usingFull`). */
export type SmallResult = { kind: "ok"; analysis: Analysis; usingFull: string[] } | { kind: "empty" };
export type RotationResult = { full: Analysis; small: SmallResult; compare: CompareRow[] | null };

type Lookup = (id: string | null) => DexOption | null;
type ComboId = "full" | "small";

const COMBOS: readonly { id: ComboId; label: string; hint: string }[] = [
  { id: "full", label: "Full combo", hint: "todas as skills" },
  { id: "small", label: "Small combo", hint: "sem a skill mais longa" },
];

// ---------- peças pequenas ----------

function Stat({ label, value, className = "", wide = false }: { label: string; value: ReactNode; className?: string; wide?: boolean }) {
  return (
    <div className={`rounded-lg border border-line bg-raised px-3 py-2 ${wide ? "col-span-2" : ""}`}>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className={`mt-0.5 text-sm font-semibold ${className}`}>{value}</dd>
    </div>
  );
}

function StatusIcon({ value }: { value: boolean | null }) {
  if (value === null) return <Minus className="mx-auto size-4 text-muted" aria-label="Sem conta" />;
  return value ? <CircleCheck className={`mx-auto size-4 ${okText}`} aria-label="Fecha" /> : <CircleX className={`mx-auto size-4 ${badText}`} aria-label="Não fecha" />;
}

const chip = "inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-xs";

function TeamCard({ index, total, required, members, lookup }: { index: number; total: number; required: number; members: Plan["teams"][number]["members"]; lookup: Lookup }) {
  const margin = total - required;
  const ok = margin >= 0;
  return (
    <Card className="flex flex-col border-l-4 border-l-gold">
      <div className="flex items-baseline justify-between gap-3">
        <h4 className="font-semibold">Rotação {index + 1}</h4>
        <p className="text-right">
          <b className="text-lg tabular-nums">{fmtK(total)}</b>{" "}
          <span className={`text-sm tabular-nums ${ok ? okText : badText}`}>({fmtSignedK(margin)})</span>
        </p>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-ink" role="presentation">
        <div className={`h-full rounded-full ${ok ? "bg-emerald-400" : "bg-red-400"}`} style={{ width: `${Math.min(100, (total / required) * 100)}%` }} />
      </div>
      <ul className="mt-3 flex-1">
        {pokebarOrder(members).map((m, i) => (
          <li key={`${m.id ?? m.name}-${i}`} className="flex items-center gap-3 border-b border-dashed border-line py-1.5 last:border-0">
            <PokemonThumb src={lookup(m.id)?.image ?? null} alt="" className="size-8" />
            <span className="min-w-0 flex-1 truncate text-sm">{m.name}</span>
            {m.lure && (
              <span className={`${chip} border-line text-muted`}>
                <Shield className="size-3" aria-hidden /> lure
              </span>
            )}
            {m.berry && (
              <span className={`${chip} border-gold/40 text-gold`} title={`Brute Berry: +${BRUTE_BERRY_PCT}%`}>
                <Cherry className="size-3" aria-hidden /> berry
              </span>
            )}
            {(m.debuff ?? 0) > 0 && (
              <span className={`${chip} border-red-400/40 text-red-400`} title={`Debuff: -${fmtNum(m.debuff ?? 0)}% de dano`}>
                -{fmtNum(m.debuff ?? 0)}%
              </span>
            )}
            <b className="tabular-nums">{fmtK(m.dmg)}</b>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function HintBlock({ hint, unit }: { hint: Hint; unit: string }) {
  return (
    <div className="mt-4 rounded-lg border border-gold/30 bg-gold/5 p-4 text-sm">
      <p className="flex items-start gap-2">
        <Lightbulb className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden />
        <span>
          <b>Dica:</b> a melhor divisão possível hoje é a abaixo. Para fechar o hazard 0 ({fmtK(hint.need)}), faltam <b>{fmtK(hint.totalMissing)}</b> no total.
        </span>
      </p>
      <ul className="mt-3 space-y-3">
        {hint.teams.map(({ team, missing, weakest }, i) => (
          <li key={i}>
            <b>
              {unit} {i + 1} — {fmtK(team.total)}
            </b>{" "}
            {missing > 0 ? <span className={badText}>(falta {fmtK(missing)})</span> : <span className={okText}>(já fecha)</span>}
            <p className="text-muted">
              {pokebarOrder(team.members).map((m) => `${m.name}${m.lure ? " (lure)" : ""} ${fmtNum(m.dmg)}k`).join(" + ")}
              {missing > 0 && weakest && (
                <>
                  {" "}
                  → foque em <b className="text-fg">{weakest.name}</b> (+{fmtK(missing)})
                </>
              )}
            </p>
          </li>
        ))}
      </ul>
      {hint.teams.some((t) => t.missing > 0) && (
        <p className="mt-3 text-muted">
          Comece pela {unit.toLowerCase()} mais perto de fechar ({fmtK(hint.teams.find((t) => t.missing > 0)!.missing)} de falta) e vá subindo os pokémons mais fracos de cada{" "}
          {unit.toLowerCase()}.
        </p>
      )}
    </div>
  );
}

// ---------- resumo e escolha de combo ----------

function hazardText(m: ModeAnalysis): { text: string; className: string } {
  if (m.error) return { text: "sem conta", className: "text-muted" };
  if (m.best === null) return { text: "nenhum", className: badText };
  return { text: `hazard ${m.best}`, className: okText };
}

function ComboTile({ combo, analysis, small, selected, onSelect }: { combo: (typeof COMBOS)[number]; analysis: Analysis | null; small: SmallResult | null; selected: boolean; onSelect: () => void }) {
  let body: ReactNode;
  if (analysis && !analysis.countError) {
    body = (
      <ul className="mt-3 space-y-1.5">
        {analysis.modes.map((m) => {
          const h = hazardText(m);
          return (
            <li key={m.mode.id} className="flex items-baseline justify-between gap-3 text-sm">
              <span className="text-muted">{m.mode.label}</span>
              <b className={`text-base tabular-nums ${h.className}`}>{h.text}</b>
            </li>
          );
        })}
        {small?.kind === "ok" && small.usingFull.length > 0 && (
          <li className="pt-1 text-xs text-muted">
            {small.usingFull.length} {small.usingFull.length === 1 ? "pokémon sem small usa" : "pokémons sem small usam"} o dano do full
          </li>
        )}
      </ul>
    );
  } else if (analysis?.countError) {
    body = <p className="mt-3 text-sm text-muted">Time incompleto.</p>;
  } else {
    body = <p className="mt-3 text-sm text-muted">Preencha o dano do small combo.</p>;
  }
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={`rounded-xl border p-4 text-left transition-colors ${selected ? "border-gold bg-gold/10" : "border-line bg-panel hover:border-gold/50"}`}
    >
      <span className="flex items-baseline justify-between gap-2">
        <span className={`font-semibold ${selected ? "text-gold" : ""}`}>{combo.label}</span>
        <span className="text-xs text-muted">{combo.hint}</span>
      </span>
      {body}
    </button>
  );
}

// ---------- detalhe de um modo ----------

function ModeDetail({ m, comboLabel, lookup }: { m: ModeAnalysis; comboLabel: string; lookup: Lookup }) {
  if (m.error) {
    return (
      <Card className="border-red-400/40">
        <h3 className={`font-semibold ${badText}`}>{m.mode.label}</h3>
        <p className="mt-1 text-sm text-muted">{m.error}</p>
      </Card>
    );
  }
  if (m.best === null) {
    return (
      <Card>
        <p className="text-xs uppercase tracking-wide text-muted">
          {comboLabel} · {m.mode.label}
        </p>
        <h3 className={`mt-1 flex items-center gap-2 text-xl font-semibold ${badText}`}>
          <CircleX className="size-6" aria-hidden /> Nenhum hazard fecha
        </h3>
        <p className="mt-1 text-sm text-muted">O time não bate nem o hazard 0 ({fmtK(requiredDamage(0))}) em todos os times.</p>
        {m.hint && <HintBlock hint={m.hint} unit={m.mode.unit} />}
      </Card>
    );
  }

  const b = m.best;
  const r = m.result!;
  const plan = r.plan!;
  const fx = effectsOf(b);
  return (
    <>
      <Card>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-wide text-muted">
              {comboLabel} · {m.mode.label}
            </p>
            <h3 className={`mt-1 flex items-center gap-2 text-2xl font-semibold ${okText}`}>
              <CircleCheck className="size-7" aria-hidden /> Hazard {b}
            </h3>
            <p className="mt-0.5 text-sm text-muted">É até onde esse time vai.</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-muted">Dano exigido por {m.mode.unit.toLowerCase()}</p>
            <p className="text-2xl font-semibold tabular-nums">
              ~{fmtK(requiredDamage(b))}
              {ESTIMATED_HAZARDS.has(b) && <span className="ml-1 text-sm font-normal text-muted">(estimado)</span>}
            </p>
          </div>
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          <Stat label="Precision" value={precisionFor(b)} />
          <Stat label="Dano causado" value={b ? fx.damageDealt : "—"} className={b ? badText : ""} />
          <Stat label="Dano recebido" value={b ? fx.damageTaken : "—"} className={b ? badText : ""} />
          <Stat label="Drops" value={dropsFor(b)} />
          <Stat label="Diferença entre times" value={fmtK(plan.spread)} />
          <Stat label="Menor margem" value={fmtK(plan.minMargin)} />
          {r.runePct > 0 && <Stat label="Runas" value={`+${fmtNum(r.runePct)}%`} />}
          {r.berryCount > 0 && <Stat label="Brute Berry" value={`${r.berryCount} ${r.berryCount === 1 ? "pokémon" : "pokémons"} (+${BRUTE_BERRY_PCT}%)`} />}
          {r.debuffCount > 0 && <Stat label="Debuff" value={`${r.debuffCount} ${r.debuffCount === 1 ? "pokémon" : "pokémons"}`} className={badText} />}
        </dl>

        {(r.flexLure || r.lureCount > 0) && (
          <div className="mt-4 space-y-1.5 border-t border-line pt-3 text-sm text-muted">
            {r.flexLure && (
              <p>
                Você marcou <b className="text-fg">{r.lureCount} lures</b>: todos podem ser tank, então o app escolheu a melhor divisão, mesmo com dois marcados na mesma dupla. Em cada
                dupla só um faz o lure e o outro joga como normal.
              </p>
            )}
            {r.lureCount > 0 && (
              <p>
                Em cada rotação, o Pokémon com <b className="text-fg">lure</b> fica em cima e o normal embaixo, na mesma ordem da sua Pokébar.
              </p>
            )}
          </div>
        )}
      </Card>

      <div className={`grid gap-4 md:grid-cols-2 ${m.mode.groups === 3 ? "xl:grid-cols-3" : ""}`}>
        {plan.teams.map((t, i) => (
          <TeamCard key={i} index={i} total={t.total} required={r.required} members={t.members} lookup={lookup} />
        ))}
      </div>
    </>
  );
}

// ---------- tabelas ----------

function AllHazards({ modes, highlight }: { modes: ModeAnalysis[]; highlight: number | null }) {
  return (
    <Card className="p-0">
      <details className="group">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 [&::-webkit-details-marker]:hidden">
          <span>
            <span className="font-semibold">Todos os hazards</span>
            <span className="ml-2 text-sm text-muted">tabela completa, com o que cada modo fecha</span>
          </span>
          <ChevronDown className="size-5 shrink-0 text-muted transition-transform group-open:rotate-180" aria-hidden />
        </summary>
        <div className="border-t border-line px-5 pb-5 pt-3">
          <p className="text-sm text-muted">Valores com ~ são aproximados; os com * (hazards 6 a 9 e 16) são estimados.</p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[34rem] text-sm">
              <thead>
                <tr className="text-left">
                  <th className={th}>Hazard</th>
                  <th className={`${th} text-center`}>Dano exigido</th>
                  <th className={`${th} text-center`}>Dano causado</th>
                  <th className={`${th} text-center`}>Dano recebido</th>
                  <th className={`${th} text-center`}>Drops</th>
                  <th className={`${th} text-center`}>Precision</th>
                  {modes.map((m) => (
                    <th key={m.mode.id} className={`${th} text-center`}>
                      {m.mode.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {HAZARDS.map((h) => {
                  const fx = effectsOf(h);
                  return (
                    <tr key={h} className={`border-t border-line ${h === highlight ? "bg-gold/10" : ""}`}>
                      <td className={`${td} font-medium`}>{h}</td>
                      <td className={`${td} text-center tabular-nums`}>
                        ~{fmtK(requiredDamage(h))}
                        {ESTIMATED_HAZARDS.has(h) ? "*" : ""}
                      </td>
                      <td className={`${td} text-center ${badText}`}>{fx.damageDealt}</td>
                      <td className={`${td} text-center ${badText}`}>{fx.damageTaken}</td>
                      <td className={`${td} text-center`}>{dropsFor(h)}</td>
                      <td className={`${td} text-center`}>{precisionFor(h)}</td>
                      {modes.map((m) => (
                        <td key={m.mode.id} className={td}>
                          <StatusIcon value={m.ok[h] ?? null} />
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </details>
    </Card>
  );
}

function CompareTable({ rows }: { rows: CompareRow[] }) {
  const withSmall = rows.some((r) => r.small !== null);
  const text = (c: CompareCell): { label: string; className: string } => {
    if (!("hazard" in c)) return { label: c.kind === "count" ? "precisa de 6 pokémons" : "—", className: "text-muted" };
    return c.hazard === null ? { label: "nenhum", className: badText } : { label: `hazard ${c.hazard}`, className: okText };
  };
  const cell = (c: CompareCell | undefined, key: string) => {
    if (!c) {
      return (
        <td key={key} className={`${td} text-center text-muted`} title="Sem o dano do small combo de todos os pokémons desse time">
          —
        </td>
      );
    }
    const t = text(c);
    return (
      <td key={key} className={`${td} text-center font-medium tabular-nums ${t.className}`}>
        {t.label}
      </td>
    );
  };
  return (
    <Card>
      <h3 className="font-semibold">Comparar times</h3>
      <p className="mt-1 text-sm text-muted">Maior hazard que cada time fecha em cada modo.</p>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[28rem] text-sm">
          <thead>
            <tr className="text-left">
              <th className={th} rowSpan={2}>
                Time
              </th>
              <th className={`${th} border-b border-line text-center`} colSpan={MODES.length}>
                Full combo
              </th>
              {withSmall && (
                <th className={`${th} border-b border-l border-line text-center`} colSpan={MODES.length}>
                  Small combo
                </th>
              )}
            </tr>
            <tr className="text-left">
              {MODES.map((m) => (
                <th key={`f-${m.id}`} className={`${th} text-center`}>
                  {m.label}
                </th>
              ))}
              {withSmall &&
                MODES.map((m, i) => (
                  <th key={`s-${m.id}`} className={`${th} text-center ${i === 0 ? "border-l border-line" : ""}`}>
                    {m.label}
                  </th>
                ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className="border-t border-line">
                <td className={td}>
                  {r.name || "Sem nome"}
                  {r.current && <span className="text-muted"> (atual)</span>}
                </td>
                {r.full.map((c, j) => cell(c, `f-${j}`))}
                {withSmall && MODES.map((_, j) => cell(r.small?.[j], `s-${j}`))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

// ---------- tela de resultados ----------

export function RotationResults({ result, lookup, initialCombo = "full", initialMode = "3x3" }: { result: RotationResult; lookup: Lookup; initialCombo?: ComboId; initialMode?: Mode["id"] }) {
  const { full, small, compare } = result;
  const [combo, setCombo] = useState<ComboId>(initialCombo);
  const [modeId, setModeId] = useState<Mode["id"]>(initialMode);

  const analysisOf = (id: ComboId): Analysis | null => (id === "full" ? full : small.kind === "ok" ? small.analysis : null);
  const analysis = analysisOf(combo);
  const comboMeta = COMBOS.find((c) => c.id === combo)!;
  const mode = analysis?.modes.find((m) => m.mode.id === modeId) ?? analysis?.modes[0] ?? null;

  return (
    <div className="space-y-4">
      {/* Resumo: o que cada combo fecha. Clicar escolhe qual detalhar abaixo. */}
      <div className="grid gap-3 sm:grid-cols-2" role="group" aria-label="Escolher combo">
        {COMBOS.map((c) => (
          <ComboTile key={c.id} combo={c} analysis={analysisOf(c.id)} small={c.id === "small" ? small : null} selected={combo === c.id} onSelect={() => setCombo(c.id)} />
        ))}
      </div>

      {analysis === null ? (
        <Card className="flex items-start gap-3 border-gold/40 bg-gold/5">
          <TriangleAlert className="mt-0.5 size-5 shrink-0 text-gold" aria-hidden />
          <p className="text-sm">
            Preencha o dano do <b>Small combo</b> (sem a skill mais longa) de pelo menos um pokémon, na coluna <b>Small combo (k)</b>, e clique em <b>Montar rotação</b>. Quem ficar sem
            small usa o dano do full. O time do small combo aparece aqui.
          </p>
        </Card>
      ) : analysis.countError ? (
        <Card className="flex items-start gap-3 border-red-400/40">
          <TriangleAlert className={`mt-0.5 size-5 shrink-0 ${badText}`} aria-hidden />
          <p className={`text-sm ${badText}`}>{analysis.countError}</p>
        </Card>
      ) : (
        mode && (
          <>
            <div role="tablist" aria-label="Modo da hunt" className="flex flex-wrap gap-2">
              {analysis.modes.map((m) => {
                const h = hazardText(m);
                const on = m.mode.id === mode.mode.id;
                return (
                  <button
                    key={m.mode.id}
                    type="button"
                    role="tab"
                    aria-selected={on}
                    onClick={() => setModeId(m.mode.id)}
                    className={`rounded-lg border px-4 py-2 text-sm font-medium transition-colors ${on ? "border-gold bg-gold/10 text-gold" : "border-line bg-raised text-muted hover:border-gold/50 hover:text-fg"}`}
                  >
                    {m.mode.label} <span className={`ml-1 text-xs ${on ? "" : h.className}`}>· {h.text}</span>
                  </button>
                );
              })}
            </div>
            {combo === "small" && small.kind === "ok" && small.usingFull.length > 0 && (
              <p className="rounded-lg border border-line bg-raised px-4 py-2.5 text-sm text-muted">
                Sem small combo preenchido, entraram com o dano do <b className="text-fg">full</b>: <b className="text-fg">{small.usingFull.join(", ")}</b>.
              </p>
            )}
            <ModeDetail m={mode} comboLabel={comboMeta.label} lookup={lookup} />
            <AllHazards modes={analysis.modes} highlight={mode.best} />
          </>
        )
      )}

      {compare && <CompareTable rows={compare} />}
    </div>
  );
}
