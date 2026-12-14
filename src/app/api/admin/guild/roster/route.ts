import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth/session";
import { GuildDataError } from "@/lib/guild/boostData";
import { loadGuildFolder } from "@/lib/guild/files";
import { syncRoster } from "@/lib/guild/roster";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Sincroniza os logins com a exportação mais recente (quem entrou ganha login, quem saiu perde). Só para o admin. */
export async function POST() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Entre na Administração para sincronizar." }, { status: 401 });
  }
  try {
    const { exports } = await loadGuildFolder();
    if (exports.length === 0) return NextResponse.json({ error: "Ainda não há nenhuma exportação salva." }, { status: 400 });
    return NextResponse.json({ ok: true, roster: await syncRoster(exports) });
  } catch (e) {
    return NextResponse.json({ error: e instanceof GuildDataError ? e.message : "Não foi possível sincronizar os logins." }, { status: 500 });
  }
}
