import { Card } from "@/components/ui/Card";
import { fmtK } from "@/lib/damageTest/format";
import { dropsFor, effectsOf, ESTIMATED_HAZARDS, HAZARD_LEVELS, hasDamage, precisionFor, requiredDamage } from "@/lib/damageTest/hazards";
import { badText, okText, td, th } from "./ui";

export function HazardsTab() {
  return (
    <Card>
      <h2 className="text-lg font-semibold">Efeitos de cada hazard</h2>
      <p className="mt-1 text-sm text-muted">
        Os hazards (Bênçãos de Arceus) vão do 0 ao 30 e cada nível soma o mesmo padrão: -3% dano causado, +5% dano recebido, -1% crítico, +1% sofrer crítico,
        +5% XP, +0,5% saque e +2% Amuleto Shiny. A partir do 5 entra a evasão e precisão selvagem (+1% por nível). Os drops{" "}
        <b className="text-fg">Legend</b> são liberados a partir do hazard 5, os <b className="text-fg">Mythic</b> a partir do 10 e os{" "}
        <b className="text-fg">Sealed Legend/Mythic</b> a partir do 11. O <b className="text-fg">dano exigido</b> é o que o time precisa bater: valores com ~ são
        aproximados, os hazards 6 a 9 e 16 são estimados e a partir do 18 ainda não há dano medido (por isso o teste de dano calcula até o 17).
      </p>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[56rem] text-sm">
          <thead>
            <tr className="text-left">
              <th className={th}>Hazard</th>
              <th className={`${th} text-center`}>Dano exigido</th>
              <th className={`${th} text-center`}>Dano causado</th>
              <th className={`${th} text-center`}>Dano recebido</th>
              <th className={`${th} text-center`}>Crítico</th>
              <th className={`${th} text-center`}>Sofrer crítico</th>
              <th className={`${th} text-center`}>XP</th>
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
                <tr key={h} className="border-t border-line">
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
  );
}
