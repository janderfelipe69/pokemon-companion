import { GUILD_RULES, parseExportedAt, type Board, type BoardRow } from "./board";

/**
 * Desenha a imagem de progresso da guilda num <canvas>, no estilo da janela "Guilda" do jogo
 * (azul-marinho, painel lateral com emblema e mural, cartões por membro).
 * Tudo é mostrado em PONTOS (nenhum valor de saldo).
 *
 * As coordenadas são "lógicas" (1200 px de largura). Quem chama pode aplicar
 * ctx.scale(2, 2) para uma imagem mais nítida.
 */

export const BOARD_WIDTH = 1200;

const FONT = '"DejaVu Sans", Verdana, "Segoe UI", Arial, sans-serif';
/** Altura da linha de base em relação ao topo do texto (DejaVu Sans). */
const ASCENT = 0.928;

const rgb = (r: number, g: number, b: number) => `rgb(${r}, ${g}, ${b})`;
// Azul-marinho do jogo
const BG = rgb(9, 21, 43);
const PANEL = rgb(16, 39, 73);
const PANEL_LINE = rgb(32, 66, 112);
const CARD = rgb(20, 47, 86);
const CARD_ALT = rgb(24, 55, 99);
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
const RISK_BG = rgb(70, 36, 48);
const BLUE_BG = rgb(20, 56, 100);
const GREEN_DOT = rgb(70, 214, 110);
const GRAY_DOT = rgb(118, 130, 150);

// ---- medidas ----
const W = BOARD_WIDTH;
const margin = 30;
const contentW = W - margin * 2;
const titleH = 58;
const topGap = 18;
const topH = 290;
const legendH = 56;
const tableHeadH = 30;
const sectionHeadH = 38;
const rowH = 42;
const cardH = 36;
const noteH = 20;
const footerBaseH = 62;

type Note = { text: string; color: string };

const fmtDay = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

function fmtExportedAt(text: string): string {
  const d = parseExportedAt(text);
  if (!d) return text || "data desconhecida";
  return d.toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

/** Avisos do rodapé (dados incompletos, entradas e saídas). A altura da imagem depende deles. */
function footerNotes(board: Board): Note[] {
  const notes: Note[] = [];
  const bank = board.bank;
  if (bank) {
    const incomplete = bank.closedWeeks.filter((w) => w.incomplete);
    if (incomplete.length) {
      notes.push({
        text: `Atenção: sem exportação no domingo da semana de ${incomplete.map((w) => fmtDay(w.start)).join(", ")}. Os pontos do fim dela podem ter ficado de fora do banco.`,
        color: AMBER,
      });
    }
    if (bank.missingWeeks.length) {
      notes.push({
        text: `Sem nenhuma exportação na semana de ${bank.missingWeeks.map(fmtDay).join(", ")}: ninguém ganhou nem perdeu banco nela.`,
        color: AMBER,
      });
    }
  }
  if (board.joined.length) notes.push({ text: `Entraram na guilda desde a exportação anterior: ${board.joined.join(", ")}`, color: TEAL });
  if (board.departed.length) notes.push({ text: `Saíram da guilda desde a exportação anterior: ${board.departed.join(", ")}`, color: RISK });
  return notes;
}

export function boardHeight(board: Board): number {
  const sectionsH = board.sections.reduce((sum, s) => sum + sectionHeadH + s.members.length * rowH, 0);
  return titleH + topGap + topH + 16 + legendH + tableHeadH + sectionsH + footerBaseH + footerNotes(board).length * noteH;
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

export function drawBoard(ctx: Ctx, board: Board, emblem: CanvasImageSource | null = null): void {
  const p = new Painter(ctx);
  const H = boardHeight(board);
  const { totals } = board;
  const R = GUILD_RULES;

  p.rect(0, 0, W, H, BG);

  // ---- barra de título (como a janela do jogo) ----
  const titleGrad = ctx.createLinearGradient(0, 0, 0, titleH);
  titleGrad.addColorStop(0, TITLE_TOP);
  titleGrad.addColorStop(1, TITLE_BOTTOM);
  p.rect(0, 0, W, titleH, titleGrad);
  p.line(0, titleH, W, titleH, PANEL_LINE);
  p.shield(margin, 17, 24, rgb(122, 168, 224));
  p.text(margin + 36, 14, "Guilda", 24, TEXT_PRIMARY, true);
  p.text(margin + 36 + p.width("Guilda", 24, true) + 18, 20, "Progresso semanal  ·  pontos + doações + banco", 14, TEXT_SECOND);
  p.textRight(W - margin, 12, fmtExportedAt(board.exportedAt), 13, TEXT_SECOND);
  const weekLabel = board.bank ? `Semana ${fmtDay(board.bank.currentWeek.start)} a ${fmtDay(board.bank.currentWeek.end)}  ·  ${board.bank.monthLabel}` : "";
  if (weekLabel) p.textRight(W - margin, 31, weekLabel, 12, TEXT_MUTED);

  // ---- painel esquerdo: emblema, nome e números ----
  const topY = titleH + topGap;
  const leftW = 330;
  p.rrect(margin, topY, leftW, topH, 14, PANEL, PANEL_LINE);
  const lcx = margin + leftW / 2;
  if (emblem) ctx.drawImage(emblem, lcx - 38, topY + 12, 76, 76);
  else p.circle(lcx, topY + 50, 34, CARD_ALT, PANEL_LINE, 2);
  p.textCenter(lcx, topY + 96, p.fit(board.guildLabel, 20, leftW - 32, true), 20, TEXT_PRIMARY, true);

  // barra de progresso médio (a "barra de nível" do jogo)
  p.text(margin + 18, topY + 128, "Progresso médio da semana", 12, TEXT_MUTED);
  p.textRight(margin + leftW - 18, topY + 128, `${totals.avgPct}%`, 12, TEXT_PRIMARY, true);
  p.bar(margin + 18, topY + 146, leftW - 36, 9, totals.avgPct / 100, BLUE);

  const leader = board.rows.find((r) => r.rank === "Líder");
  const infoRows: [string, string, string][] = [
    ["Líder", leader ? leader.name : "—", GOLD],
    ["Membros", String(board.rows.length), BLUE],
    ["Pontos (diárias)", String(totals.points), TEAL],
    ["Pontos (doações)", String(totals.donations), AMBER],
    ["Total da guilda", String(totals.guild), VIOLET],
  ];
  infoRows.forEach(([label, value, color], i) => {
    const ry = topY + 170 + i * 23;
    p.rrect(margin + 18, ry + 3, 10, 10, 3, color);
    p.text(margin + 36, ry, label, 13, TEXT_SECOND);
    p.textRight(margin + leftW - 18, ry, p.fit(value, 13, 150, true), 13, TEXT_PRIMARY, true);
  });

  // ---- painel direito: mural + destaques ----
  const rx = margin + leftW + 16;
  const rw = contentW - leftW - 16;
  p.rrect(rx, topY, rw, 134, 14, PANEL, PANEL_LINE);
  p.circle(rx + 22, topY + 24, 5, GOLD);
  p.text(rx + 36, topY + 14, "Mural da guilda", 16, TEXT_PRIMARY, true);
  const mural =
    `Meta mensal ${R.monthGoal} pontos, ${R.goal} por semana. Pontos que sobram vão pro banco e cobrem semanas fracas; o banco zera todo mês. ` +
    `Daily normal 1, wildscape 2, primal 4. Doação: ${R.balancePerPoint} de saldo = 1 ponto. ` +
    `Não bateu a meta? 100k por ponto restante. Boss da guilda domingo às 21h30.`;
  p.wrap(mural, 13, rw - 36)
    .slice(0, 4)
    .forEach((line, i) => p.text(rx + 18, topY + 44 + i * 20, line, 13, TEXT_SECOND));

  const tile = (x0: number, y0: number, w: number, h: number, title: string, accent: string, bg: string, member: BoardRow | null, big: string | null, sub: string) => {
    p.rrect(x0, y0, w, h, 12, bg, accent);
    p.text(x0 + 14, y0 + 9, title, 11, accent, true);
    if (member) {
      const acR = 17;
      const acCx = x0 + 14 + acR;
      const acCy = y0 + h - 10 - acR + 2;
      p.circle(acCx, acCy, acR, TRACK, accent, 2);
      p.textCenter(acCx, acCy - 6, initialsOf(member.name), 12, accent, true);
      const nameX = acCx + acR + 10;
      const avail = x0 + w - 10 - nameX;
      p.text(nameX, y0 + 28, p.fit(member.name, 15, avail, true), 15, TEXT_PRIMARY, true);
      p.text(nameX, y0 + 48, p.fit(sub, 12, avail), 12, TEXT_SECOND);
    } else {
      p.text(x0 + 14, y0 + 23, big ?? "—", 20, accent, true);
      p.text(x0 + 14, y0 + h - 19, p.fit(sub, 11, w - 24), 11, TEXT_SECOND);
    }
  };

  const gap = 12;
  const t1W = (rw - gap * 3) / 4;
  const t1Y = topY + 146;
  tile(rx, t1Y, t1W, 68, "TOP NÍVEL", GOLD, GOLD_BG, board.topLevel, null, `Nível ${board.topLevel.level}`);
  tile(rx + (t1W + gap), t1Y, t1W, 68, "TOP PONTOS", TEAL, TEAL_BG, board.topPoints, null, `Pontos ${board.topPoints.points}`);
  tile(rx + (t1W + gap) * 2, t1Y, t1W, 68, "TOP DOAÇÕES", AMBER, AMBER_BG, board.topDonations, null, `Doações ${board.topDonations.donations}`);
  tile(rx + (t1W + gap) * 3, t1Y, t1W, 68, "TOP TOTAL (MEMBROS)", VIOLET, VIOLET_BG, board.topTotal, null, `Pontos ${board.topTotal.total}`);

  const t2W = (rw - gap * 2) / 3;
  const t2Y = t1Y + 68 + 10;
  const weeksClosed = board.bank?.closedWeeks.length ?? 0;
  tile(rx, t2Y, t2W, 66, "BANCO DA GUILDA", BLUE, BLUE_BG, null, signed(totals.bank), `${weeksClosed} ${weeksClosed === 1 ? "semana fechada" : "semanas fechadas"} no mês`);
  if (board.topBank) tile(rx + t2W + gap, t2Y, t2W, 66, "MAIOR BANCO", TEAL, TEAL_BG, board.topBank, null, `${signed(board.topBank.bank)} pontos`);
  else tile(rx + t2W + gap, t2Y, t2W, 66, "MAIOR BANCO", TEAL, TEAL_BG, null, "—", "Ninguém com banco positivo ainda");
  tile(rx + (t2W + gap) * 2, t2Y, t2W, 66, "MEMBROS EM RISCO", RISK, RISK_BG, null, String(totals.risk), `Abaixo de ${R.riskThreshold}% e sem banco pra cobrir`);

  // ---- legenda ----
  const ly = topY + topH + 16;
  const legend: [string, string][] = [
    [RISK, "Meta não batida"],
    [TEAL, "Meta batida"],
    [AMBER, "Coberto pelo banco"],
    [GOLD_BRIGHT, `${R.dailyWeekMax} pontos de diárias = destaque`],
  ];
  let lx = margin;
  for (const [color, label] of legend) {
    p.rrect(lx, ly + 2, 12, 12, 3, color);
    p.text(lx + 18, ly, label, 12, TEXT_SECOND);
    lx += 18 + p.width(label, 12) + 26;
  }
  p.circle(lx + 4, ly + 8, 4, GREEN_DOT);
  p.text(lx + 14, ly, "Online", 12, TEXT_SECOND);
  lx += 14 + p.width("Online", 12) + 20;
  p.circle(lx + 4, ly + 8, 4, GRAY_DOT);
  p.text(lx + 14, ly, "Offline", 12, TEXT_SECOND);
  p.text(margin, ly + 22, `Nome vermelho = abaixo de ${R.riskThreshold}% da meta e sem banco pra cobrir`, 12, RISK);
  p.text(margin + 500, ly + 22, board.hasPrevious ? "Nível (+/-N) = nível atual e variação desde a exportação anterior" : "Nível = nível atual", 12, TEXT_MUTED);

  // ---- colunas da tabela (relativas a margin) ----
  const x0 = margin;
  const xName = x0 + 50;
  const endPts = x0 + 340;
  const endDon = x0 + 400;
  const endTot = x0 + 460;
  const xBar = x0 + 484;
  const barW = 220;
  const xMeta = x0 + 726;
  const endBank = x0 + 930;
  const xMonth = x0 + 954;
  const monthBarW = 150;

  const hy = ly + legendH - 16;
  p.textRight(endPts, hy, "Pontos", 12, TEXT_MUTED);
  p.textRight(endDon, hy, "Doações", 12, TEXT_MUTED);
  p.textRight(endTot, hy, "Total", 12, TEXT_MUTED);
  p.text(xBar, hy, `Progresso (cima: /${R.dailyWeekMax}  baixo: /${R.donationWeekPts})`, 12, TEXT_MUTED);
  p.text(xMeta, hy, `Meta ${R.goal}`, 12, TEXT_MUTED);
  p.textRight(endBank, hy, "Banco", 12, TEXT_MUTED);
  p.text(xMonth, hy, `Mês (/${R.monthGoal})`, 12, TEXT_MUTED);

  // ---- seções e cartões dos membros ----
  let y = hy + 22;
  for (const section of board.sections) {
    p.text(x0 + 4, y + 8, `${section.tier} (${section.members.length})`, 14, TEXT_PRIMARY, true);
    const labelW = p.width(`${section.tier} (${section.members.length})`, 14, true);
    p.line(x0 + labelW + 16, y + 17, W - margin, y + 17, PANEL_LINE);
    y += sectionHeadH;

    for (const r of section.members) {
      const cy = y + cardH / 2;
      const max = r.maxPoints;

      if (max) {
        const grad = ctx.createLinearGradient(x0, 0, W - margin, 0);
        grad.addColorStop(0, rgb(104, 80, 22));
        grad.addColorStop(1, rgb(32, 42, 66));
        p.rrect(x0, y, contentW, cardH, 10, grad, GOLD_BRIGHT);
      } else {
        p.rrect(x0, y, contentW, cardH, 10, CARD, r.atRisk ? rgb(120, 60, 66) : PANEL_LINE);
      }

      // avatar e status
      p.circle(x0 + 24, cy, 14, TRACK, max ? GOLD_BRIGHT : PANEL_LINE, max ? 2 : 1);
      p.textCenter(x0 + 24, cy - 5, initialsOf(r.name), 11, max ? GOLD_BRIGHT : TEXT_SECOND);
      p.circle(x0 + 35, cy + 10, 4.5, r.status === "online" ? GREEN_DOT : GRAY_DOT, max ? rgb(60, 50, 30) : CARD, 1.5);

      // nome, nível, dias offline
      const nameColor = max ? GOLD_BRIGHT : r.atRisk ? RISK : TEXT_PRIMARY;
      p.text(xName, cy - 15, r.name, 14, nameColor, true);
      if (max) p.text(xName + p.width(r.name, 14, true) + 6, cy - 15, "★", 14, GOLD_BRIGHT, true);
      let sub = `Nível ${r.level}`;
      p.text(xName, cy + 1, sub, 11, TEXT_MUTED);
      let subX = xName + p.width(sub, 11);
      if (r.levelDelta !== null && r.levelDelta !== 0) {
        const deltaTxt = r.levelDelta > 0 ? ` (+${r.levelDelta})` : ` (${r.levelDelta})`;
        p.text(subX, cy + 1, deltaTxt, 11, r.levelDelta > 0 ? TEAL : RISK);
        subX += p.width(deltaTxt, 11);
      }
      if (r.daysOffline !== null) {
        sub = `  ·  há ${r.daysOffline}d offline`;
        p.text(subX, cy + 1, sub, 11, TEXT_MUTED);
      }

      // pontos | doações | total
      p.textRight(endPts - 6, cy - 8, String(r.points), max ? 13 : 13, max ? GOLD_BRIGHT : TEXT_SECOND, max);
      p.textRight(endDon - 6, cy - 8, String(r.donations), 13, TEXT_SECOND);
      p.textRight(endTot - 6, cy - 8, String(r.total), 14, r.goalHit ? TEAL : r.covered ? AMBER : TEXT_PRIMARY, true);

      // barras: cima = diárias, baixo = doações
      const barColor = r.goalHit ? TEAL : r.covered ? AMBER : RISK;
      p.bar(xBar, cy - 11, barW, 8, r.points / R.dailyWeekMax, max ? GOLD_BRIGHT : barColor);
      p.bar(xBar, cy + 3, barW, 8, r.donations / R.donationWeekPts, barColor);

      // meta da semana
      const metaTxt = `${r.pct}%`;
      p.text(xMeta, cy - 8, metaTxt, 13, r.goalHit ? TEAL : r.covered ? AMBER : TEXT_MUTED, true);
      const chipX = xMeta + p.width(metaTxt, 13, true) + 8;
      if (r.goalHit) p.text(chipX, cy - 8, "OK", 12, TEAL, true);
      else if (r.covered) p.text(chipX, cy - 8, "banco cobre", 11, AMBER, true);

      // banco do mês
      p.textRight(endBank, cy - 9, signed(r.bank), 15, bankColor(r.bank), true);

      // progresso do mês
      const monthTxt = `${r.monthTotal}/${R.monthGoal}`;
      const monthDone = r.monthTotal >= R.monthGoal;
      p.text(xMonth, cy - 12, monthTxt, 12, monthDone ? TEAL : TEXT_PRIMARY, true);
      p.bar(xMonth, cy + 4, monthBarW, 7, r.monthTotal / R.monthGoal, monthDone ? TEAL : BLUE);

      y += rowH;
    }
  }

  // ---- rodapé ----
  const bankWeeks = board.bank?.closedWeeks.length ?? 0;
  p.text(
    margin,
    y + 10,
    `Banco = soma de (total da semana - ${R.goal}) das semanas fechadas do mês; semanas fechadas em ${board.bank?.monthLabel ?? "este mês"}: ${bankWeeks}. Zera todo mês.`,
    11,
    TEXT_MUTED,
  );
  p.text(margin, y + 28, `Barras: diárias na escala de ${R.dailyWeekMax} pontos, doações na de ${R.donationWeekPts} pontos (máx. semanal). Meta ${R.goal}: vermelhas até bater, verdes depois.`, 11, TEXT_MUTED);
  const maxNote = contentW;
  footerNotes(board).forEach((note, i) => {
    p.text(margin, y + 46 + i * noteH, p.fit(note.text, 11, maxNote), 11, note.color);
  });
}
