import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth/session";
import { deleteDbExport, ExportStoreError, saveDbExport } from "@/lib/guild/exportsDb";
import { guildFileName, saveGuildExport } from "@/lib/guild/files";
import { parseGuildExport } from "@/lib/guild/parse";

export const runtime = "nodejs";

const EXPORTED_AT_RE = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/;

/**
 * Salva um JSON de guilda. Primeiro tenta a pasta data/guild (funciona no seu computador); se o disco não
 * deixar (Vercel é somente leitura), guarda no banco de dados. Só para quem está logado na Administração.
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

  // 1) pasta data/guild
  try {
    const file = await saveGuildExport(data);
    return NextResponse.json({ ok: true, file, storage: "pasta" });
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "EEXIST") {
      return NextResponse.json({ error: "Essa exportação já está na pasta." }, { status: 409 });
    }
    // qualquer outro erro de disco (somente leitura, sem permissão...): cai para o banco de dados
  }

  // 2) banco de dados
  try {
    await saveDbExport(data);
    return NextResponse.json({ ok: true, file: guildFileName(data), storage: "banco" });
  } catch (e) {
    if (e instanceof ExportStoreError) return NextResponse.json({ error: e.message }, { status: e.status });
    return NextResponse.json({ error: "Não foi possível salvar a exportação." }, { status: 500 });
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
