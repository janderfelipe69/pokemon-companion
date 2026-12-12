"use client";

import { useEffect, useRef, useState, type MouseEvent, type RefObject } from "react";
import type { Board } from "@/lib/guild/board";
import { BOARD_WIDTH, boardHeight, drawBoard, type RowHit } from "@/lib/guild/render";

/** A imagem é desenhada em 2x para ficar nítida ao baixar. */
const SCALE = 2;

type Props = {
  board: Board;
  /** O pai usa isto para baixar/copiar a imagem. */
  canvasRef: RefObject<HTMLCanvasElement | null>;
  ariaLabel: string;
  /** Destaca a linha dessa pessoa (quem está olhando). */
  highlightName?: string;
  /** Chamado ao clicar/tocar na linha de um membro. */
  onSelectMember?: (name: string) => void;
};

/** A imagem do quadro. Cada linha é clicável: leva ao histórico da pessoa. */
export function GuildBoardCanvas({ board, canvasRef, ariaLabel, highlightName, onSelectMember }: Props) {
  const [emblem, setEmblem] = useState<HTMLImageElement | null>(null);
  const hitsRef = useRef<RowHit[]>([]);

  useEffect(() => {
    const img = new Image();
    img.onload = () => setEmblem(img);
    img.src = "/guild/emblem.png";
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = BOARD_WIDTH * SCALE;
    canvas.height = boardHeight(board) * SCALE;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    hitsRef.current = drawBoard(ctx, board, emblem, { highlightName });
  }, [board, emblem, highlightName, canvasRef]);

  /** Qual membro está na altura do clique (a imagem aparece reduzida na tela, então converte a escala). */
  function memberAt(event: MouseEvent<HTMLCanvasElement>): string | null {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.height === 0) return null;
    const y = ((event.clientY - rect.top) * boardHeight(board)) / rect.height;
    return hitsRef.current.find((hit) => y >= hit.y && y <= hit.y + hit.h)?.name ?? null;
  }

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label={ariaLabel}
      className="block h-auto w-full"
      onClick={(event) => {
        const name = memberAt(event);
        if (name && onSelectMember) onSelectMember(name);
      }}
      onMouseMove={(event) => {
        if (!onSelectMember) return;
        event.currentTarget.style.cursor = memberAt(event) ? "pointer" : "default";
      }}
    />
  );
}
