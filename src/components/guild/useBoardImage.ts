"use client";

import { useState, type RefObject } from "react";

export type BoardMessage = { tone: "ok" | "error"; text: string };

function fileSlug(guild: string): string {
  return guild.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "guilda";
}

/** Baixar e copiar a imagem do quadro (usado na tela de leitura dos membros). */
export function useBoardImage(canvasRef: RefObject<HTMLCanvasElement | null>, guild: string, exportedAt: string) {
  const [message, setMessage] = useState<BoardMessage | null>(null);

  function toBlob(): Promise<Blob | null> {
    return new Promise((resolve) => {
      const canvas = canvasRef.current;
      if (!canvas) return resolve(null);
      canvas.toBlob((blob) => resolve(blob), "image/png");
    });
  }

  async function download() {
    const blob = await toBlob();
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${fileSlug(guild)}-${exportedAt.slice(0, 10) || "semana"}.png`;
    a.click();
    URL.revokeObjectURL(url);
    setMessage({ tone: "ok", text: "Imagem baixada." });
  }

  async function copy() {
    try {
      const blob = await toBlob();
      if (!blob) throw new Error("sem imagem");
      if (typeof ClipboardItem === "undefined" || !navigator.clipboard?.write) {
        setMessage({ tone: "error", text: "Este navegador não permite copiar imagens. Use “Baixar PNG”." });
        return;
      }
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      setMessage({ tone: "ok", text: "Imagem copiada. É só colar no Discord ou no WhatsApp." });
    } catch {
      setMessage({ tone: "error", text: "Não foi possível copiar. Use “Baixar PNG”." });
    }
  }

  return { message, download, copy };
}
