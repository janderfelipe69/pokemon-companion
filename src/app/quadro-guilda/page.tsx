import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";
import { AdminLogin } from "@/components/admin/AdminLogin";
import { GuildBoard } from "@/components/guild/GuildBoard";
import { isAdminAuthenticated } from "@/lib/auth/session";
import { loadGuildFolder } from "@/lib/guild/files";
import { loadJoinDates } from "@/lib/guild/roster";

export const metadata = { title: "Guilda | Pokémon Companion", robots: { index: false, follow: false } };

/** Lê a pasta a cada acesso: um JSON novo em data/guild aparece ao recarregar a página. */
export const dynamic = "force-dynamic";

type PageProps = { searchParams: Promise<{ arquivo?: string | string[] }> };

export default async function GuildPage({ searchParams }: PageProps) {
  // Página restrita ao administrador: sem sessão válida, mostra só o login e
  // NÃO lê data/guild nem envia nenhum dado da guilda ao navegador.
  if (!(await isAdminAuthenticated())) {
    return <AdminLogin />;
  }

  const params = await searchParams;
  const wanted = Array.isArray(params.arquivo) ? params.arquivo[0] : params.arquivo;

  const [{ exports, skipped }, joined] = await Promise.all([loadGuildFolder(), loadJoinDates()]);
  const canSave = true; // já validado acima: só o admin chega até aqui

  // O nome pedido na URL só vale se for um dos arquivos da pasta (nunca vira caminho de disco).
  const found = wanted ? exports.findIndex((e) => e.file === wanted) : -1;
  const index = found >= 0 ? found : 0;
  const current = exports[index] ?? null;
  const previous = exports[index + 1]?.data ?? null;

  return (
    <>
      <PageHeader href="/quadro-guilda"
        title="Guilda"
        description="Progresso semanal e banco de pontos do mês da guilda, montados a partir dos JSONs exportados do jogo."
        badge={<Badge tone="teal">{exports.length} {exports.length === 1 ? "exportação salva" : "exportações salvas"}</Badge>}
      />

      {skipped.length > 0 && (
        <Card className="mb-6 border-gold/40 bg-gold/5">
          <p className="text-sm font-medium">Alguns arquivos da pasta foram ignorados</p>
          <ul className="mt-2 space-y-1 text-sm text-muted">
            {skipped.map((s) => (
              <li key={s.file}>
                <span className="text-fg">{s.file}</span>: {s.error}
              </li>
            ))}
          </ul>
        </Card>
      )}

      <GuildBoard
        current={current?.data ?? null}
        previous={previous}
        currentFile={current?.file ?? null}
        files={exports.map(({ file, guild, exportedAt, source }) => ({ file, guild, exportedAt, source }))}
        history={exports.map((e) => e.data)}
        joined={joined}
        canSave={canSave}
      />
    </>
  );
}
