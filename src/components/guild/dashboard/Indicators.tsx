import type { ReactNode } from "react";
import { Gauge, Sigma, Target, TriangleAlert, Trophy, Users, type LucideIcon } from "lucide-react";
import { SplitBar } from "./shared";

type Props = {
  members: number;
  newcomers: number;
  totalPoints: number;
  points: number;
  donations: number;
  average: number;
  hit: number;
  risk: number;
  monthDone: number;
  goal: number;
  monthGoal: number;
  riskThreshold: number;
  onShow: (filter: "all" | "hit" | "risk") => void;
};

function Indicator({ icon: Icon, label, value, detail, color, onClick, children }: { icon: LucideIcon; label: string; value: ReactNode; detail: string; color: string; onClick?: () => void; children?: ReactNode }) {
  const body = (
    <>
      <span className="flex items-center gap-2 text-sm text-muted">
        <Icon className={`size-4 shrink-0 ${color}`} aria-hidden />
        {label}
      </span>
      <span className="mt-2 block text-3xl font-bold leading-none tabular-nums">{value}</span>
      <span className="mt-2 block text-xs text-muted">{detail}</span>
      {children}
    </>
  );
  const box = "block h-full w-full rounded-2xl border border-line bg-panel p-4 text-left shadow-card";
  return (
    <li>
      {onClick ? (
        <button type="button" onClick={onClick} className={`${box} transition-colors hover:border-gold/50 hover:bg-raised`}>
          {body}
        </button>
      ) : (
        <div className={box}>{body}</div>
      )}
    </li>
  );
}

const Of = ({ total }: { total: number }) => <span className="text-base font-medium text-muted">/{total}</span>;

/** Os seis números principais. Os que têm lista por trás levam ao ranking já filtrado. */
export function Indicators(p: Props) {
  return (
    <ul className="grid grid-cols-2 gap-3 md:grid-cols-3" aria-label="Indicadores da guilda">
      <Indicator icon={Users} color="text-info" label="Membros" value={p.members} detail={p.newcomers === 1 ? "1 novato" : `${p.newcomers} novatos`} onClick={() => p.onShow("all")} />
      <Indicator icon={Sigma} color="text-gold" label="Total de pontos" value={p.totalPoints} detail={`diárias ${p.points}, doações ${p.donations}`}>
        <SplitBar points={p.points} donations={p.donations} className="mt-2 h-1.5" />
      </Indicator>
      <Indicator icon={Gauge} color="text-violet" label="Média" value={p.average} detail="pontos por membro na semana" />
      <Indicator icon={Target} color="text-teal" label="Bateram a meta" value={<>{p.hit}<Of total={p.members} /></>} detail={`meta semanal de ${p.goal} pontos`} onClick={() => p.onShow("hit")} />
      <Indicator icon={TriangleAlert} color="text-danger" label="Em risco" value={p.risk} detail={`abaixo de ${p.riskThreshold}% da meta, sem banco que cubra`} onClick={() => p.onShow("risk")} />
      <Indicator icon={Trophy} color="text-gold" label="Meta do mês" value={<>{p.monthDone}<Of total={p.members} /></>} detail={`já fecharam os ${p.monthGoal} pontos`}>
        <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-ink">
          <span className="block h-full rounded-full bg-gold" style={{ width: `${p.members ? (p.monthDone / p.members) * 100 : 0}%` }} />
        </span>
      </Indicator>
    </ul>
  );
}
