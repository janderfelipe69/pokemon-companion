import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { guildFileName } from "./fileName";
import { parseGuildExport } from "./parse";
import type { GuildExport, GuildFileInfo } from "./types";

export const EXPORTS_SETUP_HINT =
  "As exportações ainda não podem ser salvas no banco. Rode o arquivo supabase/migrations/0026_guild_exports.sql no SQL Editor do Supabase e tente de novo.";

/** Erro "esperado": a mensagem já pode ir direto para a tela. */
export class ExportStoreError extends Error {
  /** `unavailable`: o banco não está pronto/configurado (quem chama pode tentar outro destino). */
  constructor(message: string, public status = 500, public unavailable = false) {
    super(message);
  }
}

type DbError = { code?: string; message?: string };

function translate(e: DbError): ExportStoreError {
  if (e.code === "23505") return new ExportStoreError("Essa exportação já está salva.", 409);
  if (["42P01", "PGRST205"].includes(e.code ?? "") || /guild_exports/i.test(e.message ?? "")) return new ExportStoreError(EXPORTS_SETUP_HINT, 500, true);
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

export type SaveDbResult =
  /** Salvou (e `replaced` exportações mais antigas do mesmo dia foram trocadas por esta). */
  | { status: "saved"; replaced: number }
  /** Essa exata exportação já estava salva. */
  | { status: "same" }
  /** Já existe uma exportação mais recente no mesmo dia: ela foi mantida e esta foi descartada. */
  | { status: "kept_newer"; keptAt: string };

/**
 * Guarda a exportação. Fica só UMA por guilda e por dia: a mais recente (pelo horário do `exportedAt`).
 * Enviar de novo no mesmo dia troca a anterior; enviar uma mais antiga que a já salva é ignorado.
 */
export async function saveDbExport(data: GuildExport): Promise<SaveDbResult> {
  const db = client();
  const day = data.exportedAt.slice(0, 10);
  const dayStart = `${day} 00:00:00`;
  const dayEnd = `${day} 23:59:59`;

  const { data: existing, error: readError } = await db
    .from("guild_exports")
    .select("exported_at")
    .eq("guild", data.guild)
    .gte("exported_at", dayStart)
    .lte("exported_at", dayEnd);
  if (readError) throw translate(readError);

  const times = ((existing ?? []) as { exported_at: string }[]).map((r) => r.exported_at);
  if (times.includes(data.exportedAt)) return { status: "same" };
  const newer = times.filter((t) => t > data.exportedAt).sort().pop();
  if (newer) return { status: "kept_newer", keptAt: newer };

  const { error: insertError } = await db.from("guild_exports").insert({ guild: data.guild, exported_at: data.exportedAt, data });
  if (insertError) throw translate(insertError);

  // Só depois de gravar a nova, apaga as mais antigas do mesmo dia.
  const { error: deleteError } = await db.from("guild_exports").delete().eq("guild", data.guild).gte("exported_at", dayStart).lt("exported_at", data.exportedAt);
  if (deleteError) console.error("[guild-exports] não apagou as antigas do dia:", deleteError.code, deleteError.message);
  return { status: "saved", replaced: times.length };
}

export async function deleteDbExport(guild: string, exportedAt: string): Promise<void> {
  const { error } = await client().from("guild_exports").delete().eq("guild", guild).eq("exported_at", exportedAt);
  if (error) throw translate(error);
}
