import { CalendarDays, CalendarRange, Clock } from "lucide-react";
import { TypeStrip } from "@/components/ui/TypeStrip";
import { parseExportedAt, type Board } from "@/lib/guild/board";
import { fmtDay } from "./shared";

/** Identificação da guilda, período mostrado e composição por cargo. */
export function DashboardHeader({ board }: { board: Board }) {
  const exported = parseExportedAt(board.exportedAt);
  const facts = [
    board.bank && { icon: CalendarDays, label: "Semana", value: `${fmtDay(board.bank.currentWeek.start)} a ${fmtDay(board.bank.currentWeek.end)}` },
    board.bank && { icon: CalendarRange, label: "Mês", value: board.bank.monthLabel },
    exported && { icon: Clock, label: "Dados de", value: exported.toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) },
  ].filter((f) => !!f);

  return (
    <header className="relative overflow-hidden rounded-3xl border border-line bg-gradient-to-br from-[#1c2748] via-panel to-ink shadow-card">
      <div className="flex flex-col gap-5 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 items-center gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element -- imagem local fixa */}
          <img src="/guild/emblem.png" alt="" width={72} height={72} className="size-16 shrink-0 rounded-full border-2 border-gold/70 bg-ink object-cover sm:size-18" />
          <div className="min-w-0">
            <h2 className="truncate text-2xl font-bold tracking-tight text-gold sm:text-3xl">{board.guildLabel}</h2>
            <p className="mt-1 flex flex-wrap gap-x-3 text-sm text-muted">
              {board.sections.map((s) => (
                <span key={s.tier}>
                  {s.tier} <b className="tabular-nums text-fg">{s.members.length}</b>
                </span>
              ))}
            </p>
          </div>
        </div>
        <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:flex">
          {facts.map(({ icon: Icon, label, value }) => (
            <div key={label} className="rounded-xl border border-line bg-ink/50 px-3.5 py-2 last:col-span-2 sm:last:col-span-1">
              <dt className="flex items-center gap-1.5 text-xs text-muted">
                <Icon className="size-3.5" aria-hidden /> {label}
              </dt>
              <dd className="mt-0.5 text-sm font-semibold first-letter:uppercase">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <TypeStrip className="h-1" />
    </header>
  );
}
