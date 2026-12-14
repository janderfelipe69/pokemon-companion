import { GUILD_RULES, parseExportedAt, type Board, type BoardRow } from "./board";

/**
 * Desenha a imagem de progresso da guilda num <canvas>, no estilo da janela "Guilda" do jogo (azul-marinho).
 * Tudo é mostrado em PONTOS (nenhum valor de saldo). Dentro de cada cargo, os membros ficam em ordem alfabética.
 *
 * As coordenadas são "lógicas" (1000 px de largura). Quem chama pode aplicar
 * ctx.scale(2, 2) para uma imagem mais nítida.
 */

export const BOARD_WIDTH = 1000;

const FONT = '"DejaVu Sans", Verdana, "Segoe UI", Arial, sans-serif';
/** Altura da linha de base em relação ao topo do texto (DejaVu Sans). */
const ASCENT = 0.928;

const rgb = (r: number, g: number, b: number) => `rgb(${r}, ${g}, ${b})`;
const BG = rgb(9, 21, 43);
const PANEL = rgb(16, 39, 73);
const PANEL_LINE = rgb(32, 66, 112);
const CARD = rgb(20, 47, 86);
const TRACK = rgb(11, 28, 54);
const TITLE_TOP = rgb(30, 70, 120);
const TITLE_BOTTOM = rgb(16, 43, 82);
const TEXT_PRIMARY = rgb(240, 245, 252);
const TEXT_SECOND = rgb(190, 205, 226);
const TEXT_MUTED = rgb(128, 151, 184);
const BLUE = rgb(58, 160, 240);
const TEAL = rgb(47, 208, 140);
const AMBER = rgb(235, 168, 58);
const GOLD = rgb(240, 185, 50);
const GOLD_BRIGHT = rgb(250, 205, 70);
const RISK = rgb(232, 90, 74);
const VIOLET = rgb(167, 139, 250);
const TEAL_BG = rgb(18, 58, 66);
const AMBER_BG = rgb(60, 48, 34);
const GOLD_BG = rgb(58, 50, 30);
const VIOLET_BG = rgb(38, 40, 82);
const GREEN_DOT = rgb(70, 214, 110);
const GRAY_DOT = rgb(118, 130, 150);

// ---- medidas ----
const W = BOARD_WIDTH;
const margin = 30;
const contentW = W - margin * 2;
const titleH = 64;
const headTop = titleH + 18;
const headH = 104;
const tilesGap = 14;
const tilesH = 76;
const legendH = 56;
const tableHeadH = 26;
const sectionHeadH = 44;
const rowH = 60;
const cardH = 52;
const noteH = 22;
const footerBaseH = 44;

type Note = { text: string; color: string };

const fmtDay = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

function fmtExportedAt(text: string): string {
  const d = parseExportedAt(text);
  if (!d) return text || "data desconhecida";
  return d.toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

/** Avisos do rodapé (só aparecem quando há o que avisar). A altura da imagem depende deles. */
function footerNotes(board: Board): Note[] {
  const notes: Note[] = [];
  const bank = board.bank;
  if (bank) {
    const incomplete = bank.closedWeeks.filter((w) => w.incomplete);
    if (incomplete.length) {
      notes.push({
        text: `Sem exportação no domingo da semana de ${incomplete.map((w) => fmtDay(w.start)).join(", ")}: o fim dela pode estar fora do banco.`,
        color: AMBER,
      });
    }
    if (bank.missingWeeks.length) {
      notes.push({ text: `Nenhuma exportação na semana de ${bank.missingWeeks.map(fmtDay).join(", ")}: ela não entrou no banco.`, color: AMBER });
    }
  }
  if (board.joined.length) notes.push({ text: `Entraram na guilda desde a exportação anterior: ${board.joined.join(", ")}`, color: TEAL });
  if (board.departed.length) notes.push({ text: `Saíram da guilda desde a exportação anterior: ${board.departed.join(", ")}`, color: RISK });
  return notes;
}

export function boardHeight(board: Board): number {
  const sectionsH = board.sections.reduce((sum, s) => sum + sectionHeadH + s.members.length * rowH, 0);
  return headTop + headH + tilesGap + tilesH + 18 + legendH + tableHeadH + sectionsH + footerBaseH + footerNotes(board).length * noteH;
}

type Ctx = CanvasRenderingContext2D;
type Fill = string | CanvasGradient;

class Painter {
  constructor(private ctx: Ctx) {}

  private setFont(size: number, bold: boolean) {
    this.ctx.font = `${bold ? "bold " : ""}${size}px ${FONT}`;
  }

  width(text: string, size: number, bold = false): number {
    this.setFont(size, bold);
    return this.ctx.measureText(text).width;
  }

  /** (x, y) é o canto superior esquerdo do texto. */
  text(x: number, y: number, text: string, size: number, color: string, bold = false) {
    this.setFont(size, bold);
    this.ctx.textBaseline = "alphabetic";
    this.ctx.textAlign = "left";
    this.ctx.fillStyle = color;
    this.ctx.fillText(text, x, y + size * ASCENT);
  }

  /** Texto alinhado à direita em `xRight`. */
  textRight(xRight: number, y: number, text: string, size: number, color: string, bold = false) {
    this.text(xRight - this.width(text, size, bold), y, text, size, color, bold);
  }

  /** Texto centralizado em `cx`. */
  textCenter(cx: number, y: number, text: string, size: number, color: string, bold = false) {
    this.text(cx - this.width(text, size, bold) / 2, y, text, size, color, bold);
  }

  /** Corta o texto com "…" se passar de maxWidth. */
  fit(text: string, size: number, maxWidth: number, bold = false): string {
    if (this.width(text, size, bold) <= maxWidth) return text;
    let t = text;
    while (t.length > 1 && this.width(`${t}…`, size, bold) > maxWidth) t = t.slice(0, -1);
    return `${t}…`;
  }

  /** Quebra o texto em linhas que cabem em maxWidth. */
  wrap(text: string, size: number, maxWidth: number): string[] {
    const lines: string[] = [];
    let line = "";
    for (const word of text.split(" ")) {
      const test = line ? `${line} ${word}` : word;
      if (line && this.width(test, size) > maxWidth) {
        lines.push(line);
        line = word;
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);
    return lines;
  }

  rect(x: number, y: number, w: number, h: number, fill: Fill) {
    this.ctx.fillStyle = fill;
    this.ctx.fillRect(x, y, w, h);
  }

  line(x0: number, y0: number, x1: number, y1: number, color: string) {
    this.ctx.strokeStyle = color;
    this.ctx.lineWidth = 1;
    this.ctx.beginPath();
    this.ctx.moveTo(x0, y0 + 0.5);
    this.ctx.lineTo(x1, y1 + 0.5);
    this.ctx.stroke();
  }

  private roundPath(x: number, y: number, w: number, h: number, r: number) {
    const c = this.ctx;
    const rr = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + rr, y);
    c.arcTo(x + w, y, x + w, y + h, rr);
    c.arcTo(x + w, y + h, x, y + h, rr);
    c.arcTo(x, y + h, x, y, rr);
    c.arcTo(x, y, x + w, y, rr);
    c.closePath();
  }

  rrect(x: number, y: number, w: number, h: number, r: number, fill: Fill, outline?: string, outlineWidth = 1) {
    this.roundPath(x, y, w, h, r);
    this.ctx.fillStyle = fill;
    this.ctx.fill();
    if (outline) {
      const inset = outlineWidth / 2;
      this.roundPath(x + inset, y + inset, w - outlineWidth, h - outlineWidth, Math.max(0, r - inset));
      this.ctx.strokeStyle = outline;
      this.ctx.lineWidth = outlineWidth;
      this.ctx.stroke();
    }
  }

  circle(cx: number, cy: number, r: number, fill: string, outline?: string, outlineWidth = 1) {
    this.ctx.beginPath();
    this.ctx.arc(cx, cy, r, 0, Math.PI * 2);
    this.ctx.fillStyle = fill;
    this.ctx.fill();
    if (outline) {
      this.ctx.beginPath();
      this.ctx.arc(cx, cy, r - outlineWidth / 2, 0, Math.PI * 2);
      this.ctx.strokeStyle = outline;
      this.ctx.lineWidth = outlineWidth;
      this.ctx.stroke();
    }
  }

  /** Barra de progresso com trilho escuro, como a barra de nível do jogo. */
  bar(x: number, y: number, w: number, h: number, frac: number, color: string) {
    this.rrect(x, y, w, h, h / 2, TRACK, PANEL_LINE);
    const fillPx = Math.floor(w * Math.min(1, Math.max(0, frac)));
    if (fillPx >= h) this.rrect(x, y, fillPx, h, h / 2, color);
    else if (fillPx > 0) this.rect(x, y, fillPx, h, color);
  }

  shield(x: number, y: number, s: number, fill: string) {
    const c = this.ctx;
    c.beginPath();
    c.moveTo(x + s / 2, y);
    c.lineTo(x + s, y + s * 0.2);
    c.lineTo(x + s * 0.92, y + s * 0.62);
    c.quadraticCurveTo(x + s * 0.8, y + s * 0.9, x + s / 2, y + s);
    c.quadraticCurveTo(x + s * 0.2, y + s * 0.9, x + s * 0.08, y + s * 0.62);
    c.lineTo(x, y + s * 0.2);
    c.closePath();
    c.fillStyle = fill;
    c.fill();
  }
}

function initialsOf(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .map((w) => Array.from(w)[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

const signed = (n: number) => (n > 0 ? `+${n}` : String(n));
const bankColor = (n: number) => (n > 0 ? TEAL : n < 0 ? RISK : TEXT_MUTED);

/** Onde cada membro foi desenhado (coordenadas lógicas da imagem), para saber em qual nome clicaram. */
export type RowHit = { name: string; y: number; h: number };

type DrawOptions = {
  /** Nome a destacar com um contorno azul e "você" (a pessoa que está olhando). */
  highlightName?: string;
};

const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

export function drawBoard(ctx: Ctx, board: Board, emblem: CanvasImageSource | null = null, options: DrawOptions = {}): RowHit[] {
  const hits: RowHit[] = [];
  const p = new Painter(ctx);
  const H = boardHeight(board);
  const R = GUILD_RULES;

  p.rect(0, 0, W, H, BG);

  // ---- barra de título ----
  const titleGrad = ctx.createLinearGradient(0, 0, 0, titleH);
  titleGrad.addColorStop(0, TITLE_TOP);
  titleGrad.addColorStop(1, TITLE_BOTTOM);
  p.rect(0, 0, W, titleH, titleGrad);
  p.line(0, titleH, W, titleH, PANEL_LINE);
  p.shield(margin, 18, 28, rgb(122, 168, 224));
  p.text(margin + 40, 15, "Guilda", 28, TEXT_PRIMARY, true);
  p.text(margin + 40 + p.width("Guilda", 28, true) + 18, 24, "Progresso semanal  ·  pontos + doações + banco", 15, TEXT_SECOND);
  if (board.bank) {
    p.textRight(W - margin, 12, `Semana ${fmtDay(board.bank.currentWeek.start)} a ${fmtDay(board.bank.currentWeek.end)}`, 16, TEXT_PRIMARY, true);
    p.textRight(W - margin, 36, `${board.bank.monthLabel}  ·  atualizado ${fmtExportedAt(board.exportedAt)}`, 12, TEXT_SECOND);
  } else {
    p.textRight(W - margin, 22, fmtExportedAt(board.exportedAt), 14, TEXT_SECOND);
  }

  // ---- cabeçalho: emblema, nome da guilda, regra e os números que importam ----
  p.rrect(margin, headTop, contentW, headH, 14, PANEL, PANEL_LINE);
  if (emblem) ctx.drawImage(emblem, margin + 16, headTop + 16, 72, 72);
  else p.circle(margin + 52, headTop + 52, 34, CARD, PANEL_LINE, 2);
  p.text(margin + 104, headTop + 18, p.fit(board.guildLabel, 26, 380, true), 26, TEXT_PRIMARY, true);
  p.text(margin + 104, headTop + 58, `Meta ${R.goal}/semana  ·  ${R.monthGoal}/mês`, 15, TEXT_SECOND);
  p.text(margin + 104, headTop + 78, `${R.balancePerPoint} de saldo = 1 ponto  ·  sobra vai pro banco`, 13, TEXT_MUTED);

  const hit = board.rows.filter((r) => r.goalHit).length;
  const stats: [string, string, string][] = [
    [String(board.rows.length), "membros", BLUE],
    [String(hit), "bateram a meta", TEAL],
    [String(board.totals.risk), "em risco", RISK],
  ];
  stats.forEach(([value, label, color], i) => {
    const cx = W - margin - 280 + i * 120;
    p.textCenter(cx, headTop + 18, value, 36, color, true);
    p.textCenter(cx, headTop + 68, label, 13, TEXT_SECOND);
  });

  // ---- cartões de destaque ----
  const tilesY = headTop + headH + tilesGap;
  const gap = 12;
  const tileW = (contentW - gap * 3) / 4;
  const tile = (i: number, title: string, accent: string, bg: string, member: BoardRow, sub: string) => {
    const x0 = margin + i * (tileW + gap);
    p.rrect(x0, tilesY, tileW, tilesH, 12, bg, accent);
    p.text(x0 + 14, tilesY + 9, title, 11, accent, true);
    const acR = 18;
    const acCx = x0 + 14 + acR;
    const acCy = tilesY + 47;
    p.circle(acCx, acCy, acR, TRACK, accent, 2);
    p.textCenter(acCx, acCy - 6, initialsOf(member.name), 13, accent, true);
    const nameX = acCx + acR + 10;
    const avail = x0 + tileW - 10 - nameX;
    p.text(nameX, tilesY + 28, p.fit(member.name, 16, avail, true), 16, TEXT_PRIMARY, true);
    p.text(nameX, tilesY + 50, p.fit(sub, 13, avail), 13, TEXT_SECOND);
  };
  tile(0, "TOP NÍVEL", GOLD, GOLD_BG, board.topLevel, `Nível ${board.topLevel.level}`);
  tile(1, "TOP PONTOS", TEAL, TEAL_BG, board.topPoints, `Pontos ${board.topPoints.points}`);
  tile(2, "TOP DOAÇÕES", AMBER, AMBER_BG, board.topDonations, `Doações ${board.topDonations.donations}`);
  tile(3, "TOP TOTAL (MEMBROS)", VIOLET, VIOLET_BG, board.topTotal, `Pontos ${board.topTotal.total}`);

  // ---- legenda ----
  const ly = tilesY + tilesH + 18;
  const legend: [string, string][] = [
    [VIOLET, "Novato"],
    [RISK, "Meta não batida"],
    [TEAL, "Meta batida"],
    [AMBER, "Banco cobre"],
    [GOLD_BRIGHT, `${R.dailyWeekMax} pts de diárias`],
  ];
  let lx = margin;
  for (const [color, label] of legend) {
    p.rrect(lx, ly + 3, 14, 14, 4, color);
    p.text(lx + 22, ly, label, 14, TEXT_SECOND);
    lx += 22 + p.width(label, 14) + 24;
  }
  p.circle(lx + 5, ly + 10, 5, GREEN_DOT);
  p.text(lx + 16, ly, "Online", 14, TEXT_SECOND);
  lx += 16 + p.width("Online", 14) + 20;
  p.circle(lx + 5, ly + 10, 5, GRAY_DOT);
  p.text(lx + 16, ly, "Offline", 14, TEXT_SECOND);
  p.text(margin, ly + 26, `Nome vermelho = abaixo de ${R.riskThreshold}% da meta e sem banco pra cobrir`, 13, RISK);
  p.text(margin + 470, ly + 26, board.hasPrevious ? "Nível (+/-N) = variação desde a exportação anterior" : "Nível = nível atual", 13, TEXT_MUTED);

  // ---- colunas ----
  const x0 = margin;
  const xName = x0 + 38;
  const endPts = x0 + 324;
  const endDon = x0 + 388;
  const endTot = x0 + 452;
  const xBar = x0 + 474;
  const barW = 150;
  const xMeta = x0 + 642;
  const endBank = x0 + 834;
  const endMonth = x0 + contentW - 14;

  const hy = ly + legendH - 4;
  p.textRight(endPts, hy, "Pontos", 13, TEXT_MUTED);
  p.textRight(endDon, hy, "Doações", 13, TEXT_MUTED);
  p.textRight(endTot, hy, "Total", 13, TEXT_MUTED);
  p.text(xBar, hy, `cima /${R.dailyWeekMax}  baixo /${R.donationWeekPts}`, 12, TEXT_MUTED);
  p.text(xMeta, hy, `Meta ${R.goal}`, 13, TEXT_MUTED);
  p.textRight(endBank, hy, "Banco", 13, TEXT_MUTED);
  p.textRight(endMonth, hy, "Mês", 13, TEXT_MUTED);

  // ---- seções e cartões (ordem alfabética, definida no cálculo do quadro) ----
  let y = hy + tableHeadH;
  for (const section of board.sections) {
    const title = `${section.tier} (${section.members.length})`;
    p.text(x0 + 4, y + 10, title, 17, TEXT_PRIMARY, true);
    p.line(x0 + p.width(title, 17, true) + 18, y + 21, W - margin, y + 21, PANEL_LINE);
    y += sectionHeadH;

    for (const r of section.members) {
      const cy = y + cardH / 2;
      const max = r.maxPoints;

      if (max) {
        const grad = ctx.createLinearGradient(x0, 0, W - margin, 0);
        grad.addColorStop(0, rgb(104, 80, 22));
        grad.addColorStop(1, rgb(32, 42, 66));
        p.rrect(x0, y, contentW, cardH, 10, grad, GOLD_BRIGHT);
      } else if (r.isNew) {
        // Novato: cartão roxo (igual ao dourado de quem faz 168 pontos), para dar para ver de longe.
        const grad = ctx.createLinearGradient(x0, 0, W - margin, 0);
        grad.addColorStop(0, rgb(78, 56, 140));
        grad.addColorStop(1, rgb(30, 42, 74));
        p.rrect(x0, y, contentW, cardH, 10, grad, VIOLET, 2);
      } else {
        p.rrect(x0, y, contentW, cardH, 10, CARD, r.atRisk ? rgb(120, 60, 66) : PANEL_LINE);
      }

      const mine = options.highlightName ? sameName(r.name, options.highlightName) : false;
      if (mine) p.rrect(x0, y, contentW, cardH, 10, "rgba(0, 0, 0, 0)", BLUE, 2);
      hits.push({ name: r.name, y, h: cardH });

      // status, nome, nível, dias offline
      p.circle(x0 + 20, cy, 6, r.status === "online" ? GREEN_DOT : GRAY_DOT);
      const nameColor = max ? GOLD_BRIGHT : r.isNew ? VIOLET : r.atRisk ? RISK : TEXT_PRIMARY;
      const nameTxt = p.fit(r.name, 17, 246 - (max ? 24 : 0), true);
      p.text(xName, cy - 20, nameTxt, 17, nameColor, true);
      if (max) p.text(xName + p.width(nameTxt, 17, true) + 6, cy - 20, "★", 17, GOLD_BRIGHT, true);
      let tagX = xName + p.width(nameTxt, 17, true) + (max ? 28 : 8);
      if (r.isNew) {
        p.text(tagX, cy - 17, "novo", 12, VIOLET, true);
        tagX += p.width("novo", 12, true) + 8;
      }
      if (mine) p.text(tagX, cy - 17, "você", 12, BLUE, true);
      const lvl = `Nível ${r.level}`;
      p.text(xName, cy + 2, lvl, 13, TEXT_MUTED);
      let subX = xName + p.width(lvl, 13);
      if (r.levelDelta !== null && r.levelDelta !== 0) {
        const deltaTxt = r.levelDelta > 0 ? ` (+${r.levelDelta})` : ` (${r.levelDelta})`;
        p.text(subX, cy + 2, deltaTxt, 13, r.levelDelta > 0 ? TEAL : RISK);
        subX += p.width(deltaTxt, 13);
      }
      if (r.daysOffline !== null) {
        const offTxt = `  ·  há ${r.daysOffline}d`;
        p.text(subX, cy + 2, offTxt, 13, TEXT_MUTED);
        subX += p.width(offTxt, 13);
      }
      if (r.isNew && r.joinedAt) p.text(subX, cy + 2, `  ·  entrou ${r.joinedAt.slice(8, 10)}/${r.joinedAt.slice(5, 7)}`, 13, VIOLET, true);

      // pontos | doações | total
      p.textRight(endPts - 6, cy - 10, String(r.points), 17, max ? GOLD_BRIGHT : TEXT_SECOND, max);
      p.textRight(endDon - 6, cy - 10, String(r.donations), 17, TEXT_SECOND);
      p.textRight(endTot - 6, cy - 11, String(r.total), 19, r.goalHit ? TEAL : r.covered ? AMBER : TEXT_PRIMARY, true);

      // barras: cima = diárias, baixo = doações
      const barColor = r.goalHit ? TEAL : r.covered ? AMBER : RISK;
      p.bar(xBar, cy - 14, barW, 10, r.points / R.dailyWeekMax, max ? GOLD_BRIGHT : barColor);
      p.bar(xBar, cy + 3, barW, 10, r.donations / R.donationWeekPts, barColor);

      // meta da semana
      const metaTxt = `${r.pct}%`;
      p.text(xMeta, cy - 10, metaTxt, 16, r.goalHit ? TEAL : r.covered ? AMBER : TEXT_MUTED, true);
      const chipX = xMeta + p.width(metaTxt, 16, true) + 8;
      if (r.goalHit) p.text(chipX, cy - 9, "OK", 14, TEAL, true);
      else if (r.covered) p.text(chipX, cy - 8, "banco cobre", 12, AMBER, true);

      // banco e mês
      p.textRight(endBank, cy - 11, signed(r.bank), 20, bankColor(r.bank), true);
      const monthDone = r.monthTotal >= R.monthGoal;
      p.textRight(endMonth, cy - 10, `${r.monthTotal}/${R.monthGoal}`, 17, monthDone ? TEAL : TEXT_PRIMARY, true);

      y += rowH;
    }
  }

  // ---- rodapé ----
  const bankWeeks = board.bank?.closedWeeks.length ?? 0;
  p.text(margin, y + 8, `Banco = soma de (semana - ${R.goal}) das semanas fechadas do mês (${bankWeeks}). Zera todo mês.`, 13, TEXT_MUTED);
  footerNotes(board).forEach((note, i) => {
    p.text(margin, y + 32 + i * noteH, p.fit(note.text, 13, contentW), 13, note.color);
  });
  return hits;
}
