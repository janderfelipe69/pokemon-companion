import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { guildFileName } from "./fileName";
import { parseGuildExport } from "./parse";
import type { GuildExport, GuildFileInfo } from "./types";

export const EXPORTS_SETUP_HINT =
  "As exportações ainda não podem ser salvas no banco. Rode o arquivo supabase/migrations/0026_guild_exports.sql no SQL Editor do Supabase e tente de novo.";

/** Erro "esperado": a mensagem já pode ir direto para a tela. */
export class ExportStoreError extends Error {
  constructor(message: string, public status = 500) {
    super(message);
  }
}

type DbError = { code?: string; message?: string };

function translate(e: DbError): ExportStoreError {
  if (e.code === "23505") return new ExportStoreError("Essa exportação já está salva.", 409);
  if (["42P01", "PGRST205"].includes(e.code ?? "") || /guild_exports/i.test(e.message ?? "")) return new ExportStoreError(EXPORTS_SETUP_HINT);
  console.error("[guild-exports]", e.code, e.message);
  return new ExportStoreError("Não foi possível falar com o banco de dados. Tente de novo.");
}

function client() {
  try {
    return createAdminClient();
  } catch {
    throw new ExportStoreError("O Supabase não está configurado neste ambiente, então não dá pra salvar no banco.");
  }
}

export type DbGuildExport = GuildFileInfo & { data: GuildExport };

/** Exportações salvas no banco (as mais recentes primeiro). Quem chama decide o que fazer se falhar. */
export async function listDbExports(): Promise<DbGuildExport[]> {
  const { data, error } = await client().from("guild_exports").select("data").order("exported_at", { ascending: false }).limit(200);
  if (error) throw translate(error);
  const out: DbGuildExport[] = [];
  for (const row of (data ?? []) as { data: unknown }[]) {
    try {
      const parsed = parseGuildExport(row.data);
      out.push({ file: guildFileName(parsed), guild: parsed.guild, exportedAt: parsed.exportedAt, source: "banco", data: parsed });
    } catch {
      // linha com formato inesperado: ignora em vez de quebrar a página
    }
  }
  return out;
}

export async function saveDbExport(data: GuildExport): Promise<void> {
  const { error } = await client().from("guild_exports").insert({ guild: data.guild, exported_at: data.exportedAt, data });
  if (error) throw translate(error);
}

export async function deleteDbExport(guild: string, exportedAt: string): Promise<void> {
  const { error } = await client().from("guild_exports").delete().eq("guild", guild).eq("exported_at", exportedAt);
  if (error) throw translate(error);
}
