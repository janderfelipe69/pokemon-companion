"use client";

import { useMemo, useRef, useState } from "react";
import { Check, Clipboard, Download, History } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { GuildBoardCanvas } from "@/components/guild/GuildBoardCanvas";
import { BoardViewTabs, GuildDashboard } from "@/components/guild/GuildDashboard";
import { MemberHistoryDialog } from "@/components/guild/MemberHistoryDialog";
import { useBoardImage } from "@/components/guild/useBoardImage";
import type { BankSource } from "@/lib/guild/bank";
import { computeBoard, parseExportedAt } from "@/lib/guild/board";
import type { GuildExport } from "@/lib/guild/types";

type Props = {
  /** A exportação mais recente. */
  current: GuildExport | null;
  /** A anterior (só para a variação de nível). */
  previous: GuildExport | null;
  /** Dados mínimos de todas as exportações (de onde saem o banco e o histórico). */
  history: BankSource[];
  /** Dia de entrada de cada membro (para destacar os novatos). */
  joined: Record<string, string>;
  /** Quem está logado: a linha dessa pessoa fica destacada. */
  memberName: string;
};

const buttonClass =
  "inline-flex items-center gap-2 rounded-lg border border-line bg-raised px-3.5 py-2 text-sm font-medium transition-colors hover:border-gold/50 hover:text-gold disabled:cursor-not-allowed disabled:opacity-50";

const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

function formatDate(exportedAt: string): string {
  const d = parseExportedAt(exportedAt);
  if (!d) return exportedAt || "data desconhecida";
  return d.toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

/** O quadro só para olhar (membros): sempre a última atualização; clicar no nome abre o histórico. */
export function GuildBoardReadOnly({ current, previous, history, joined, memberName }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [view, setView] = useState<"painel" | "imagem">("painel");
  const board = useMemo(() => (current ? computeBoard(current, previous, history, joined) : null), [current, previous, history, joined]);
  const image = useBoardImage(canvasRef, current?.guild ?? "guilda", current?.exportedAt ?? "");

  if (!current || !board) {
    return (
      <Card className="px-6 py-12 text-center">
        <h2 className="text-lg font-medium">O quadro ainda não foi publicado</h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted">Assim que a liderança atualizar, o progresso da semana aparece aqui.</p>
      </Card>
    );
  }

  const myName = board.rows.find((r) => sameName(r.name, memberName))?.name ?? null;
  const names = board.rows.map((r) => r.name).sort((a, b) => a.localeCompare(b, "pt-BR", { sensitivity: "base", numeric: true }));

  return (
    <div className="space-y-4">
      <Card className="flex flex-wrap items-end gap-3 p-4">
        <div className="min-w-0 flex-1 basis-56">
          <label htmlFor="history-member" className="mb-1 block text-xs text-muted">
            Ver histórico de
          </label>
          <select
            id="history-member"
            value=""
            onChange={(e) => e.target.value && setSelected(e.target.value)}
            className="w-full rounded-lg border border-line bg-raised px-3 py-2 text-sm"
          >
            <option value="">Escolha um membro…</option>
            {names.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </div>
        {myName && (
          <button type="button" onClick={() => setSelected(myName)} className={buttonClass}>
            <History className="size-4" aria-hidden /> Meu histórico
          </button>
        )}
        <button type="button" onClick={() => void image.download()} className={buttonClass}>
          <Download className="size-4" aria-hidden /> Baixar PNG
        </button>
        <button type="button" onClick={() => void image.copy()} className={buttonClass}>
          <Clipboard className="size-4" aria-hidden /> Copiar imagem
        </button>
      </Card>

      <div aria-live="polite" className="min-h-5 text-sm">
        {image.message && (
          <p className={image.message.tone === "ok" ? "flex items-center gap-2 text-teal" : "text-red-400"}>
            {image.message.tone === "ok" && <Check className="size-4" aria-hidden />}
            {image.message.text}
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
          <Badge tone="teal">Última atualização</Badge>
          <span>{formatDate(current.exportedAt)}</span>
        </div>
        <BoardViewTabs view={view} onChange={setView} />
      </div>

      <div className={view === "painel" ? "" : "hidden"}>
        <GuildDashboard board={board} highlightName={myName ?? undefined} onSelectMember={setSelected} />
      </div>

      {/* A imagem fica montada (escondida no painel) para o "Baixar PNG" e o "Copiar imagem" funcionarem nas duas telas. */}
      <div className={view === "imagem" ? "space-y-2" : "hidden"}>
        <p className="text-sm text-muted">Esta é a imagem para postar no Discord. Toque no nome de um membro para ver o histórico.</p>
        <div className="overflow-hidden rounded-xl border border-line">
          <GuildBoardCanvas
            board={board}
            canvasRef={canvasRef}
            highlightName={myName ?? undefined}
            onSelectMember={setSelected}
            ariaLabel={`Progresso semanal da guilda ${current.guild}: ${board.totals.guild} pontos no total e ${board.totals.risk} membros em risco.`}
          />
        </div>
      </div>

      <MemberHistoryDialog name={selected} board={board} history={history} onClose={() => setSelected(null)} />
    </div>
  );
}
