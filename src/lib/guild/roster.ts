import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import type { BankSource } from "./bank";
import { listMembers } from "./boostData";
import type { LoadedGuildExport } from "./files";
import { nameKey } from "./names";
import { diffRoster, joinDateOf, type RosterSync } from "./rosterLogic";

/** Se sumirem mais nicks do que isso de uma vez, ninguém é removido (provavelmente a exportação veio incompleta). */
export const MAX_AUTO_REMOVE = 5;
/** Uma exportação com menos membros do que isso não serve para remover logins. */
export const MIN_EXPORT_MEMBERS = 10;

type DbError = { code?: string; message?: string };
const columnMissing = (e: DbError) => e.code === "42703" || /joined_at/i.test(e.message ?? "");

/** Dia de entrada de cada membro que tem a data salva, por nick (chave de `nameKey`). Falha em silêncio: sem data, sem destaque. */
export async function loadJoinDates(): Promise<Record<string, string>> {
  try {
    const { data, error } = await createAdminClient().from("guild_members").select("name, joined_at").not("joined_at", "is", null);
    if (error) return {};
    const out: Record<string, string> = {};
    for (const row of (data ?? []) as { name: string; joined_at: string }[]) out[nameKey(row.name)] = row.joined_at.slice(0, 10);
    return out;
  } catch {
    return {};
  }
}

const toSource = (e: LoadedGuildExport): BankSource => ({
  guild: e.guild,
  exportedAt: e.exportedAt,
  members: e.data.members.map((m) => ({ name: m.name, points: m.points, contribution: m.contribution })),
});

/**
 * Deixa o cadastro de logins igual à exportação mais recente (`exportsNewestFirst[0]`):
 *  - quem entrou ganha login (o nick; a senha é a dos membros) e a data de entrada;
 *  - quem saiu perde o login (o que ele guardou em boosts, trocas e medalhas sai junto);
 *  - quem já estava sem data de entrada ganha uma, se o histórico mostra quando apareceu.
 * Chame só quando essa for mesmo a exportação mais nova.
 */
export async function syncRoster(exportsNewestFirst: readonly LoadedGuildExport[]): Promise<RosterSync> {
  const result: RosterSync = { joined: [], left: [], blocked: null, datesSaved: true };
  const latest = exportsNewestFirst[0];
  if (!latest) return result;

  const asc = exportsNewestFirst.filter((e) => e.guild === latest.guild).map(toSource).reverse();
  const exportNames = latest.data.members.map((m) => m.name);
  const roster = await listMembers();
  const { joined, leaving, matched } = diffRoster(roster, exportNames);
  const db = createAdminClient();

  // Datas de entrada que já existem (se a coluna não existe, não dá para guardar datas).
  const known = new Map<number, string | null>();
  {
    const { data, error } = await db.from("guild_members").select("id, joined_at");
    if (error) result.datesSaved = false;
    else for (const row of (data ?? []) as { id: number; joined_at: string | null }[]) known.set(row.id, row.joined_at);
  }

  // 1) Quem entrou: cria o login (um por um: um nick repetido não pode travar os outros).
  for (const name of joined) {
    const joinedAt = result.datesSaved ? joinDateOf(name, asc) : null;
    let { error } = await db.from("guild_members").insert(joinedAt ? { name, joined_at: joinedAt } : { name });
    if (error && columnMissing(error)) {
      result.datesSaved = false;
      ({ error } = await db.from("guild_members").insert({ name }));
    }
    if (!error) result.joined.push(name);
    else if (error.code !== "23505") console.error("[roster] não criou o login de", name, error.code, error.message);
  }

  // 2) Quem saiu: remove o login (com trava contra exportação incompleta).
  if (leaving.length > 0) {
    if (exportNames.length < MIN_EXPORT_MEMBERS) {
      result.blocked = { names: leaving.map((m) => m.name), reason: `A exportação tem só ${exportNames.length} membros, então ninguém foi removido. Confira o arquivo.` };
    } else if (leaving.length > MAX_AUTO_REMOVE) {
      result.blocked = { names: leaving.map((m) => m.name), reason: `${leaving.length} nicks sumiram de uma vez (o limite automático é ${MAX_AUTO_REMOVE}), então ninguém foi removido. Confira o arquivo e remova pela Administração, se for isso mesmo.` };
    } else {
      const { error } = await db.from("guild_members").delete().in("id", leaving.map((m) => m.id));
      if (error) console.error("[roster] não removeu os logins", error.code, error.message);
      else result.left = leaving.map((m) => m.name);
    }
  }

  // 3) Quem já estava e não tinha data: preenche se o histórico mostra quando apareceu.
  if (result.datesSaved) {
    for (const m of matched) {
      if (known.get(m.id)) continue;
      const date = joinDateOf(m.name, asc);
      if (!date) continue;
      const { error } = await db.from("guild_members").update({ joined_at: date }).eq("id", m.id);
      if (error && columnMissing(error)) {
        result.datesSaved = false;
        break;
      }
    }
  }
  return result;
}
