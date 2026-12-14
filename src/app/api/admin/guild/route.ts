import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth/session";
import { deleteDbExport, ExportStoreError, saveDbExport } from "@/lib/guild/exportsDb";
import { guildFileName, loadGuildFolder, saveGuildExport } from "@/lib/guild/files";
import { parseGuildExport } from "@/lib/guild/parse";
import { syncRoster } from "@/lib/guild/roster";
import type { RosterSync } from "@/lib/guild/rosterLogic";

export const runtime = "nodejs";

/**
 * Depois de salvar, se esta é a exportação mais nova, deixa os logins iguais a ela: quem entrou ganha login e quem saiu perde.
 * Uma exportação antiga (retroativa) não mexe nos logins. Qualquer falha aqui NÃO impede o salvamento.
 */
async function syncAfterSave(guild: string, exportedAt: string): Promise<RosterSync | null> {
  try {
    const { exports } = await loadGuildFolder();
    const newest = exports[0];
    if (!newest || newest.guild !== guild || newest.exportedAt !== exportedAt) return null;
    return await syncRoster(exports);
  } catch (e) {
    console.error("[roster] falhou depois de salvar:", e);
    return null;
  }
}

const EXPORTED_AT_RE = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/;

/**
 * Salva um JSON de guilda, de forma automática ao enviar. Vai para o banco de dados, onde fica só UMA exportação
 * por dia (a mais recente). Se o banco não estiver pronto, tenta a pasta data/guild (computador local).
 * Só para quem está logado na Administração.
 */
export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Entre na Administração para salvar." }, { status: 401 });
  }

  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (contentLength > 1_000_000) {
    return NextResponse.json({ error: "Arquivo grande demais (máximo 1 MB)." }, { status: 413 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }

  let data;
  try {
    data = parseGuildExport(body);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Arquivo inválido." }, { status: 400 });
  }
  if (!EXPORTED_AT_RE.test(data.exportedAt)) {
    return NextResponse.json({ error: 'O arquivo precisa ter "exportedAt" no formato AAAA-MM-DD HH:MM:SS.' }, { status: 400 });
  }

  // 1) banco de dados (vale uma exportação por dia: a mais recente)
  let dbError: ExportStoreError | null = null;
  try {
    const result = await saveDbExport(data);
    const roster = result.status === "kept_newer" ? null : await syncAfterSave(data.guild, data.exportedAt);
    return NextResponse.json({ ok: true, storage: "banco", file: guildFileName(data), ...result, roster });
  } catch (e) {
    if (!(e instanceof ExportStoreError)) {
      return NextResponse.json({ error: "Não foi possível salvar a exportação." }, { status: 500 });
    }
    if (!e.unavailable) return NextResponse.json({ error: e.message }, { status: e.status });
    dbError = e; // banco não configurado / migration pendente: tenta a pasta (computador local)
  }

  // 2) pasta data/guild (só funciona onde o disco é gravável, como no seu computador)
  try {
    const file = await saveGuildExport(data);
    return NextResponse.json({ ok: true, storage: "pasta", file, status: "saved", replaced: 0, roster: await syncAfterSave(data.guild, data.exportedAt) });
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "EEXIST") {
      return NextResponse.json({ ok: true, storage: "pasta", file: guildFileName(data), status: "same" });
    }
    return NextResponse.json({ error: dbError.message }, { status: dbError.status });
  }
}

/** Apaga do banco de dados uma exportação salva pelo painel (as da pasta data/guild não são tocadas). */
export async function DELETE(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Entre na Administração para apagar." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }
  const { guild, exportedAt } = (body ?? {}) as { guild?: unknown; exportedAt?: unknown };
  if (typeof guild !== "string" || !guild.trim() || typeof exportedAt !== "string" || !EXPORTED_AT_RE.test(exportedAt)) {
    return NextResponse.json({ error: "Informe a guilda e o horário da exportação." }, { status: 400 });
  }

  try {
    await deleteDbExport(guild.trim(), exportedAt);
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof ExportStoreError) return NextResponse.json({ error: e.message }, { status: e.status });
    return NextResponse.json({ error: "Não foi possível apagar." }, { status: 500 });
  }
}
