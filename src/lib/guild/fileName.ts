import type { GuildExport } from "./types";

/** Nome padrão: GuildMembers_<guilda>_AAAA-MM-DD_HHMMSS.json (só letras, números, _ e -). */
export function guildFileName(data: GuildExport): string {
  const slug = data.guild.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "") || "guilda";
  const stamp = data.exportedAt.replace(" ", "_").replace(/:/g, "").replace("T", "_");
  return `GuildMembers_${slug}_${stamp}.json`;
}
