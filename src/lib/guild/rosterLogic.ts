import type { BankSource } from "./bank";
import { matchMember, normalizeNick } from "./boostMembers";
import { nameKey } from "./names";
export { daysBetween } from "./names";

/**
 * Lógica pura do "login automático": compara os membros do cadastro (quem tem login) com os da exportação mais recente.
 *  - nick na exportação e fora do cadastro = entrou na guilda: ganha login;
 *  - nick no cadastro e fora da exportação = saiu da guilda: perde o login.
 */
export function diffRoster<T extends { id: number; name: string }>(roster: readonly T[], exportNames: readonly string[]): { joined: string[]; leaving: T[]; matched: T[] } {
  const names: string[] = [];
  const seen = new Set<string>();
  for (const raw of exportNames) {
    const name = normalizeNick(raw);
    if (name && !seen.has(nameKey(name))) {
      seen.add(nameKey(name));
      names.push(name);
    }
  }
  const matchedIds = new Set<number>();
  const joined: string[] = [];
  for (const name of names) {
    const m = matchMember(name, roster);
    if (m) matchedIds.add(m.id);
    else joined.push(name);
  }
  return { joined, leaving: roster.filter((m) => !matchedIds.has(m.id)), matched: roster.filter((m) => matchedIds.has(m.id)) };
}

/**
 * Dia ("AAAA-MM-DD") em que o nick apareceu pela primeira vez na sequência de presença atual, olhando as exportações da
 * mais antiga para a mais nova. Se saiu e voltou, vale a volta. Devolve `null` se ele não está na última exportação ou
 * se já estava na primeira (aí não dá para saber quando entrou de verdade).
 */
export function joinDateOf(name: string, exportsAsc: readonly BankSource[]): string | null {
  const key = nameKey(name);
  let present = false;
  let start: string | null = null;
  let startIndex = -1;
  exportsAsc.forEach((e, i) => {
    const here = e.members.some((m) => nameKey(m.name) === key);
    if (here && !present) {
      start = e.exportedAt.slice(0, 10);
      startIndex = i;
    }
    if (!here) start = null;
    present = here;
  });
  return present && startIndex > 0 ? start : null;
}

/** O que a sincronização dos logins fez (devolvido pelo servidor para a tela mostrar). */
export type RosterSync = {
  /** Nicks que entraram na guilda e ganharam login. */
  joined: string[];
  /** Nicks que saíram e perderam o login. */
  left: string[];
  /** Quem saiu mas NÃO foi removido (e por quê). */
  blocked: { names: string[]; reason: string } | null;
  /** A coluna de data de entrada existe (migration 0027)? Sem ela o destaque de novato não funciona. */
  datesSaved: boolean;
};

/** Texto curto para a tela: quem entrou, quem saiu e avisos. Vazio se nada mudou. */
export function describeRoster(r: RosterSync): string {
  const parts: string[] = [];
  if (r.joined.length) parts.push(`Entraram na guilda: ${r.joined.join(", ")} (login criado).`);
  if (r.left.length) parts.push(`Saíram da guilda: ${r.left.join(", ")} (login removido).`);
  if (r.blocked) parts.push(`Não removi ${r.blocked.names.join(", ")}: ${r.blocked.reason}`);
  if (!r.datesSaved && (r.joined.length > 0 || r.left.length > 0)) parts.push("Para destacar novatos, rode a migration 0027_guild_members_joined_at.sql no Supabase.");
  return parts.join(" ");
}
