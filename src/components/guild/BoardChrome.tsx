import type { ReactNode } from "react";
import { BoardViewTabs } from "./GuildDashboard";

export type BoardView = "painel" | "imagem";

/** Linha de situação (de quando são os dados) + abas. Igual nas duas telas do quadro. */
export function BoardStatusBar({ children, view, onChange }: { children: ReactNode; view: BoardView; onChange: (view: BoardView) => void }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex min-w-0 flex-wrap items-center gap-2 text-sm text-muted">{children}</div>
      <BoardViewTabs view={view} onChange={onChange} />
    </div>
  );
}

/**
 * Painel e imagem. Os dois ficam montados: a imagem escondida permite "Baixar PNG" e "Copiar imagem"
 * a partir do painel.
 */
export function BoardViews({ view, dashboard, image, imageHint }: { view: BoardView; dashboard: ReactNode; image: ReactNode; imageHint: string }) {
  return (
    <>
      <div className={view === "painel" ? "" : "hidden"}>{dashboard}</div>
      <div className={view === "imagem" ? "space-y-2" : "hidden"}>
        <p className="text-sm text-muted">{imageHint}</p>
        <div className="overflow-hidden rounded-2xl border border-line shadow-card">{image}</div>
      </div>
    </>
  );
}
