"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Gift } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { fmtK } from "@/lib/damageTest/format";
import { bonusLines, dropsFor, effectsOf, ESTIMATED_HAZARDS, HAZARD_LEVELS, hasDamage, penaltyLines, precisionFor, requiredDamage, rewardsFor } from "@/lib/damageTest/hazards";
import { badText, okText, td, th } from "./ui";

/** Níveis cujo texto foi conferido nos prints do jogo; os outros seguem o mesmo padrão. */
const CONFIRMED_IN_GAME = [0, 4, 10, 14, 15];

function Column({ title, icon, tone, lines }: { title: string; icon: React.ReactNode; tone: string; lines: string[] }) {
  return (
    <div className="rounded-xl border border-line bg-raised/50 p-4">
      <h4 className={`flex items-center gap-2 text-sm font-semibold ${tone}`}>
        {icon} {title}
      </h4>
      <ul className="mt-3 space-y-2 text-sm">
        {lines.map((line) => (
          <li key={line} className="flex gap-2">
            <span className={`mt-2 size-1.5 shrink-0 rounded-full bg-current ${tone}`} aria-hidden />
            <span className={tone}>{line}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function HazardsTab() {
  const [level, setLevel] = useState(10);
  const known = hasDamage(level);

  return (
    <div className="space-y-4">
      <Card>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-semibold">Bênçãos de Arceus</h2>
          <p className="text-sm text-muted">Escolha o nível (hazard) para ver o que ele muda, igual à janela do jogo.</p>
        </div>

        <div role="group" aria-label="Nível do hazard" className="mt-4 flex flex-wrap gap-1.5">
          {HAZARD_LEVELS.map((h) => (
            <button
              key={h}
              type="button"
              aria-pressed={h === level}
              onClick={() => setLevel(h)}
              className={`size-9 rounded-full border text-sm font-medium tabular-nums transition-colors ${
                h === level ? "border-gold bg-gold text-ink" : "border-line bg-raised text-muted hover:border-gold/60 hover:text-fg"
              }`}
            >
              {h}
            </button>
          ))}
        </div>

        <p className="mt-6 text-center text-3xl font-semibold tracking-tight">Nível {level}</p>

        <div className="mt-5 grid gap-3 md:grid-cols-3">
          <Column title="Bônus" icon={<ArrowUp className="size-4" aria-hidden />} tone={okText} lines={bonusLines(level)} />
          <Column title="Penalidades" icon={<ArrowDown className="size-4" aria-hidden />} tone={badText} lines={penaltyLines(level)} />
          <Column title="Recompensas" icon={<Gift className="size-4" aria-hidden />} tone="text-gold" lines={rewardsFor(level)} />
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
          <div className="rounded-lg border border-line bg-raised px-3 py-2">
            <dt className="text-xs text-muted">Dano exigido por time</dt>
            <dd className="mt-0.5 text-sm font-semibold tabular-nums">
              {known ? `~${fmtK(requiredDamage(level))}` : <span className="font-normal text-muted">ainda sem dano medido</span>}
              {known && ESTIMATED_HAZARDS.has(level) && <span className="ml-1 font-normal text-muted">(estimado)</span>}
            </dd>
          </div>
          <div className="rounded-lg border border-line bg-raised px-3 py-2">
            <dt className="text-xs text-muted">Precision do time</dt>
            <dd className="mt-0.5 text-sm font-semibold tabular-nums">{precisionFor(level)}</dd>
          </div>
          <div className="col-span-2 rounded-lg border border-line bg-raised px-3 py-2 sm:col-span-1">
            <dt className="text-xs text-muted">Drops liberados</dt>
            <dd className="mt-0.5 text-sm font-semibold">{dropsFor(level)}</dd>
          </div>
        </dl>

        <p className="mt-4 text-xs text-muted">
          A cada nível, o padrão soma igual: <b className="text-fg">+5%</b> de experiência, <b className="text-fg">+0,5%</b> de saque, <b className="text-fg">+2%</b> de Amuleto Shiny,{" "}
          <b className="text-fg">-3%</b> de dano causado, <b className="text-fg">+5%</b> de dano recebido, <b className="text-fg">-1%</b> de chance crítica e{" "}
          <b className="text-fg">+1%</b> de sofrer golpes críticos. A partir do nível 5 entram a evasão e a precisão selvagem (1% no nível 5, +1% por nível).{" "}
          {CONFIRMED_IN_GAME.includes(level) ? "Este nível foi conferido no jogo." : "Este nível segue o mesmo padrão dos níveis conferidos no jogo (0, 4, 10, 14 e 15)."}
          {level >= 5 && level <= 9 && " O texto das recompensas dos níveis 5 a 9 é deduzido."} O dano exigido do 6 ao 9 e do 16 é estimado, e a partir do 18 ainda não há dano medido (por isso o
          teste de dano calcula até o 17).
        </p>
      </Card>

      <Card>
        <h3 className="font-semibold">Todos os níveis</h3>
        <p className="mt-1 text-sm text-muted">Clique numa linha para ver o nível acima.</p>
        <div className="mt-3 overflow-x-auto" tabIndex={0} role="region" aria-label="Tabela de hazards (role para o lado)">
          <table className="w-full min-w-[56rem] text-sm">
            <thead>
              <tr className="text-left">
                <th className={th}>Nível</th>
                <th className={`${th} text-center`}>Dano exigido</th>
                <th className={`${th} text-center`}>Dano causado</th>
                <th className={`${th} text-center`}>Dano recebido</th>
                <th className={`${th} text-center`}>Chance crítica</th>
                <th className={`${th} text-center`}>Sofrer críticos</th>
                <th className={`${th} text-center`}>Experiência</th>
                <th className={`${th} text-center`}>Saque</th>
                <th className={`${th} text-center`}>Amuleto Shiny</th>
                <th className={`${th} text-center`}>Evasão e precisão selvagem</th>
                <th className={`${th} text-center`}>Drops liberados</th>
                <th className={`${th} text-center`}>Precision</th>
              </tr>
            </thead>
            <tbody>
              {HAZARD_LEVELS.map((h) => {
                const fx = effectsOf(h);
                return (
                  <tr key={h} onClick={() => setLevel(h)} className={`cursor-pointer border-t border-line hover:bg-raised/60 ${h === level ? "bg-gold/10" : ""}`}>
                    <td className={`${td} font-semibold`}>{h}</td>
                    <td className={`${td} text-center tabular-nums`}>
                      {hasDamage(h) ? `~${fmtK(requiredDamage(h))}` : <span className="text-muted" title="Ainda sem dano medido">—</span>}
                      {ESTIMATED_HAZARDS.has(h) && <span className="text-muted"> (estimado)</span>}
                    </td>
                    <td className={`${td} text-center ${badText}`}>{fx.damageDealt}</td>
                    <td className={`${td} text-center ${badText}`}>{fx.damageTaken}</td>
                    <td className={`${td} text-center ${badText}`}>{fx.crit}</td>
                    <td className={`${td} text-center ${badText}`}>{fx.critTaken}</td>
                    <td className={`${td} text-center ${okText}`}>{fx.xp}</td>
                    <td className={`${td} text-center ${okText}`}>{fx.loot}</td>
                    <td className={`${td} text-center ${okText}`}>{fx.shiny}</td>
                    <td className={`${td} text-center ${badText}`}>{fx.wild}</td>
                    <td className={`${td} text-center ${okText}`}>{dropsFor(h)}</td>
                    <td className={`${td} text-center`}>{precisionFor(h)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
