import "server-only";
import { mkdir, readdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseExportedAt } from "./board";
import { listDbExports } from "./exportsDb";
import { guildFileName } from "./fileName";
import { parseGuildExport } from "./parse";
import type { GuildExport, GuildFileInfo } from "./types";

/** Pasta onde ficam os JSONs exportados da guilda (um por dia). */
export const GUILD_DIR = path.join(process.cwd(), "data", "guild");

const MAX_FILE_BYTES = 1_000_000;
/** Quantos arquivos (os de nome mais recente) a página lê por vez. */
const MAX_FILES = 200;

export type LoadedGuildExport = GuildFileInfo & { data: GuildExport };
export type GuildFolder = {
  /** Da exportação mais recente para a mais antiga (pasta + banco de dados). */
  exports: LoadedGuildExport[];
  /** Arquivos .json que não puderam ser usados, com o motivo. */
  skipped: { file: string; error: string }[];
};

export async function loadGuildFolder(): Promise<GuildFolder> {
  let names: string[];
  try {
    names = (await readdir(GUILD_DIR)).filter((n) => n.toLowerCase().endsWith(".json"));
  } catch {
    names = []; // sem a pasta, ainda vale o que está salvo no banco de dados
  }
  names = names.sort().reverse().slice(0, MAX_FILES);

  const exports: LoadedGuildExport[] = [];
  const skipped: GuildFolder["skipped"] = [];

  for (const file of names) {
    try {
      const full = path.join(GUILD_DIR, file);
      const { size } = await stat(full);
      if (size > MAX_FILE_BYTES) throw new Error("Arquivo grande demais (máximo 1 MB).");
      const data = parseGuildExport(JSON.parse((await readFile(full, "utf8")).replace(/^\uFEFF/, "")));
      exports.push({ file, guild: data.guild, exportedAt: data.exportedAt, source: "pasta", data });
    } catch (e) {
      skipped.push({ file, error: e instanceof SyntaxError ? "JSON inválido." : e instanceof Error ? e.message : "Erro ao ler." });
    }
  }

  // Exportações salvas pelo painel (banco de dados). Se o banco não estiver pronto, o quadro segue só com a pasta.
  try {
    const known = new Set(exports.map((e) => `${e.guild}|${e.exportedAt}`));
    for (const e of await listDbExports()) if (!known.has(`${e.guild}|${e.exportedAt}`)) exports.push(e);
  } catch {
    // sem Supabase ou sem a tabela: só a pasta
  }

  // Uma exportação por guilda e por dia: vale a mais recente (as outras do mesmo dia somem do quadro).
  const newestOfDay = new Map<string, string>();
  for (const e of exports) {
    const key = `${e.guild}|${e.exportedAt.slice(0, 10)}`;
    const best = newestOfDay.get(key);
    if (!best || e.exportedAt > best) newestOfDay.set(key, e.exportedAt);
  }
  const latest = exports.filter((e) => newestOfDay.get(`${e.guild}|${e.exportedAt.slice(0, 10)}`) === e.exportedAt);

  latest.sort((a, b) => (a.exportedAt === b.exportedAt ? (a.file < b.file ? 1 : -1) : a.exportedAt < b.exportedAt ? 1 : -1));
  return { exports: latest, skipped };
}

export { guildFileName };

/** Grava um JSON novo na pasta. Não sobrescreve arquivo existente (lança EEXIST). */
export async function saveGuildExport(data: GuildExport): Promise<string> {
  if (!parseExportedAt(data.exportedAt)) {
    throw new Error('O arquivo precisa ter "exportedAt" no formato AAAA-MM-DD HH:MM:SS.');
  }
  const file = guildFileName(data);
  await mkdir(GUILD_DIR, { recursive: true });
  await writeFile(path.join(GUILD_DIR, file), JSON.stringify(data, null, 2) + "\n", { encoding: "utf8", flag: "wx" });
  return file;
}
