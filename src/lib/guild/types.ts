/** Um membro exatamente como vem no JSON exportado do jogo. */
export type GuildMemberRaw = {
  name: string;
  rank: string;
  level: number;
  status: string;
  lastLogin: string;
  points: number;
  contribution: number;
};

/** Arquivo exportado da guilda (um por dia). */
export type GuildExport = {
  guild: string;
  /** "AAAA-MM-DD HH:MM:SS" */
  exportedAt: string;
  members: GuildMemberRaw[];
};

export type GuildFileInfo = {
  /** Nome do arquivo dentro de data/guild (ou o nome equivalente, se a exportação está salva no banco). */
  file: string;
  /** De onde veio: da pasta data/guild ou do banco de dados (salva pelo painel). */
  source: "pasta" | "banco";
  guild: string;
  exportedAt: string;
};
