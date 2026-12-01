import { SLICE_COLORS } from "@/lib/roulette";

type AudioCtor = typeof AudioContext;

/** Cria o áudio (só depois de um clique, senão o navegador bloqueia). `null` se não houver suporte. */
export function createAudio(): AudioContext | null {
  try {
    const Ctor: AudioCtor | undefined = window.AudioContext ?? (window as unknown as { webkitAudioContext?: AudioCtor }).webkitAudioContext;
    return Ctor ? new Ctor() : null;
  } catch {
    return null;
  }
}

function beep(ctx: AudioContext, freq: number, at: number, dur: number, type: OscillatorType, volume: number): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(volume, at + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(at);
  osc.stop(at + dur + 0.02);
}

/** O "toc" do ponteiro batendo em cada divisória. */
export function tick(ctx: AudioContext): void {
  if (ctx.state === "suspended") void ctx.resume();
  beep(ctx, 700 + Math.random() * 250, ctx.currentTime, 0.05, "triangle", 0.12);
}

/** Fanfarra curta de resultado. */
export function fanfare(ctx: AudioContext): void {
  if (ctx.state === "suspended") void ctx.resume();
  const t = ctx.currentTime;
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => beep(ctx, f, t + i * 0.11, 0.22, "square", 0.07));
  [523.25, 659.25, 783.99, 1046.5].forEach((f) => beep(ctx, f, t + 0.5, 0.7, "triangle", 0.06));
}

type Piece = { x: number; y: number; vx: number; vy: number; w: number; h: number; rot: number; vr: number; color: string };

/** Chuva de confete em um canvas que cobre a tela. Devolve uma função que cancela. */
export function confetti(canvas: HTMLCanvasElement, durationMs = 4200): () => void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return () => {};
  const width = (canvas.width = window.innerWidth);
  const height = (canvas.height = window.innerHeight);
  const pieces: Piece[] = [];
  for (let i = 0; i < 180; i++) {
    const fromLeft = i % 2 === 0;
    const angle = (fromLeft ? -60 : -120) * (Math.PI / 180) + (Math.random() - 0.5) * 0.9;
    const speed = 11 + Math.random() * 13;
    pieces.push({
      x: fromLeft ? width * 0.1 : width * 0.9,
      y: height * 0.85,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      w: 6 + Math.random() * 8,
      h: 4 + Math.random() * 6,
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.4,
      color: SLICE_COLORS[Math.floor(Math.random() * SLICE_COLORS.length)]!,
    });
  }
  let raf = 0;
  const t0 = performance.now();
  const frame = (now: number) => {
    const age = now - t0;
    ctx.clearRect(0, 0, width, height);
    const fade = age > durationMs - 800 ? Math.max(0, (durationMs - age) / 800) : 1;
    for (const p of pieces) {
      p.vy += 0.32;
      p.vx *= 0.992;
      p.vy *= 0.992;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vr;
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }
    if (age < durationMs) raf = requestAnimationFrame(frame);
    else ctx.clearRect(0, 0, width, height);
  };
  raf = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(raf);
}
