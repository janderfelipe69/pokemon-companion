import { sliceColor } from "@/lib/roulette";

export type WheelItem = { id: string; name: string; image: string | null };

/** Tamanho interno do canvas. Na tela ele encolhe com CSS; com 1200 o texto continua nítido em telas de alta densidade. */
export const WHEEL_PX = 1200;
const R = WHEEL_PX / 2 - 4;

export type WheelLayout = {
  /** Tamanho da imagem em cada fatia; `null` = fatia pequena demais, sem imagem. */
  sprite: number | null;
  /** Tamanho da letra do nome; `null` = fatia pequena demais, sem nome. */
  font: number | null;
};

/** O que cabe em cada fatia: com poucos Pokémon aparecem imagem e nome, com muitos só as cores (e a roleta não pesa). */
export function layoutFor(n: number): WheelLayout {
  if (n < 1) return { sprite: null, font: null };
  const arc = (r: number) => (2 * Math.PI * r) / n;
  const sprite = Math.min(0.3 * R, arc(0.42 * R) * 0.92);
  const font = Math.min(34, arc(0.78 * R) * 0.62);
  return { sprite: sprite >= 56 ? sprite : null, font: font >= 18 ? font : null };
}

function fit(ctx: CanvasRenderingContext2D, text: string, maxLen: number): string {
  if (ctx.measureText(text).width <= maxLen) return text;
  let out = text;
  while (out.length > 1 && ctx.measureText(`${out}…`).width > maxLen) out = out.slice(0, -1);
  return `${out.trimEnd()}…`;
}

/** Desenha a roleta parada (quem gira é o CSS). A fatia 0 começa no topo e segue no sentido horário. */
export function drawWheel(canvas: HTMLCanvasElement, items: readonly WheelItem[], images: ReadonlyMap<string, HTMLImageElement>): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const c = WHEEL_PX / 2;
  ctx.clearRect(0, 0, WHEEL_PX, WHEEL_PX);

  const n = items.length;
  if (n === 0) {
    ctx.fillStyle = "#1b2133";
    ctx.beginPath();
    ctx.arc(c, c, R, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  const step = (Math.PI * 2) / n;
  const start = (i: number) => -Math.PI / 2 + i * step;

  items.forEach((_, i) => {
    ctx.fillStyle = sliceColor(i, n);
    ctx.beginPath();
    if (n > 1) ctx.moveTo(c, c);
    ctx.arc(c, c, R, start(i), start(i) + step + (n > 1 ? 0.002 : 0));
    ctx.closePath();
    ctx.fill();
  });

  // Divisórias só quando a fatia é larga o bastante para não virar uma massa branca.
  if (n > 1 && step * R > 6) {
    ctx.strokeStyle = "rgba(255,255,255,0.85)";
    ctx.lineWidth = step * R > 14 ? 4 : 2;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      ctx.moveTo(c, c);
      ctx.lineTo(c + R * Math.cos(start(i)), c + R * Math.sin(start(i)));
    }
    ctx.stroke();
  }

  const { sprite, font } = layoutFor(n);
  if (sprite === null && font === null) return;

  items.forEach((item, i) => {
    const mid = start(i) + step / 2;
    ctx.save();
    ctx.translate(c, c);

    const img = images.get(item.id);
    if (sprite !== null && img && img.naturalWidth > 0) {
      const ratio = img.naturalWidth / img.naturalHeight;
      const w = ratio >= 1 ? sprite : sprite * ratio;
      const h = ratio >= 1 ? sprite / ratio : sprite;
      ctx.save();
      ctx.translate(0.42 * R * Math.cos(mid), 0.42 * R * Math.sin(mid));
      ctx.rotate(mid + Math.PI / 2);
      ctx.drawImage(img, -w / 2, -h / 2, w, h);
      ctx.restore();
    }

    if (font !== null) {
      ctx.rotate(mid);
      ctx.font = `700 ${font}px system-ui, "Segoe UI", sans-serif`;
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.lineJoin = "round";
      ctx.lineWidth = Math.max(3, font / 6);
      ctx.strokeStyle = "rgba(0,0,0,0.55)";
      ctx.fillStyle = "#ffffff";
      const from = sprite !== null ? 0.62 * R : 0.28 * R;
      const text = fit(ctx, item.name, 0.95 * R - from);
      ctx.strokeText(text, 0.95 * R, 0);
      ctx.fillText(text, 0.95 * R, 0);
    }
    ctx.restore();
  });
}
