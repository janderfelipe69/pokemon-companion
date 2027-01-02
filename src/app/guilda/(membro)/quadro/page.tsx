import { Badge } from "@/components/ui/Badge";
import { PageHeader } from "@/components/ui/PageHeader";
import { GuildBoardReadOnly } from "@/components/guild/GuildBoardReadOnly";
import type { BankSource } from "@/lib/guild/bank";
import { getCurrentMember } from "@/lib/guild/currentMember";
import { loadGuildFolder } from "@/lib/guild/files";
import { loadJoinDates } from "@/lib/guild/roster";

export const metadata = { title: "Quadro da guilda | Pokémon Companion", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/**
 * O quadro semanal só para os membros olharem: sempre a última atualização que o admin publicou.
 * Quem edita (envia os JSONs) é só o admin, em /quadro-guilda.
 */
export default async function MemberGuildBoardPage() {
  // O layout já mostra o login para quem não entrou; conferimos de novo aqui para nunca ler os dados sem sessão.
  const member = await getCurrentMember();
  if (!member) return null;

  const [{ exports }, joined] = await Promise.all([loadGuildFolder(), loadJoinDates()]);
  const current = exports[0]?.data ?? null;
  const previous = exports[1]?.data ?? null;

  // Para o banco e o histórico só vão nome, pontos e doações de cada exportação (nada de nível, login etc.).
  const history: BankSource[] = exports.map((e) => ({
    guild: e.guild,
    exportedAt: e.exportedAt,
    members: e.data.members.map((m) => ({ name: m.name, points: m.points, contribution: m.contribution })),
  }));

  return (
    <div className="space-y-6">
      <PageHeader href="/guilda"
        title="Quadro da guilda"
        description="Pontos da semana, banco do mês e o histórico de cada membro."
        badge={current ? <Badge tone="teal">{current.guild}</Badge> : undefined}
      />
      <GuildBoardReadOnly current={current} previous={previous} history={history} joined={joined} memberName={member.name} />
    </div>
  );
}
