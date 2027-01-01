import Link from "next/link";
import { ArrowLeftRight, ArrowRight, Gem, Medal, Package, Target, Trophy, Users, type LucideIcon } from "lucide-react";
import { HomeShortcut, type Accent } from "@/components/home/HomeShortcut";
import { MemberSummary } from "@/components/guild/MemberSummary";
import { PageHeader } from "@/components/ui/PageHeader";
import { GUILD } from "@/config/guild";
import type { NavItem } from "@/config/navigation";
import { listProjects } from "@/lib/guild/ballsData";
import { computeBoard, type BoardRow } from "@/lib/guild/board";
import { listTeams } from "@/lib/guild/cloneData";
import { vacancies } from "@/lib/guild/cloneView";
import { getCurrentMember } from "@/lib/guild/currentMember";
import { loadGuildFolder } from "@/lib/guild/files";
import { getGuildEmblem } from "@/lib/guild/guildEmblem";
import { listOffers, listWants } from "@/lib/guild/medalTradeData";
import { computeMatches } from "@/lib/guild/medalTrades";
import { nameKey } from "@/lib/guild/names";
import { loadJoinDates } from "@/lib/guild/roster";

/** Para ganhar uma nova função na guilda, é só somar um item aqui e criar a página em app/guilda/(membro)/. */
const item = (href: string, label: string, description: string, icon: LucideIcon): NavItem => ({ href, label, description, icon });

/** Um número que não pôde ser lido fica de fora, sem derrubar a página. */
async function optional<T>(read: () => Promise<T>): Promise<T | null> {
  try {
    return await read();
  } catch {
    return null;
  }
}

async function myWeek(name: string): Promise<{ row: BoardRow; updatedAt: string } | null> {
  const [{ exports }, joined] = await Promise.all([loadGuildFolder(), loadJoinDates()]);
  const current = exports[0]?.data;
  if (!current) return null;
  const history = exports.map((e) => ({ guild: e.guild, exportedAt: e.exportedAt, members: e.data.members }));
  const board = computeBoard(current, exports[1]?.data ?? null, history, joined);
  const row = board.rows.find((r) => nameKey(r.name) === nameKey(name));
  if (!row) return null;
  const [day] = current.exportedAt.split(" ");
  return { row, updatedAt: `${day!.slice(8, 10)}/${day!.slice(5, 7)}` };
}

export default async function GuildHubPage() {
  // O layout mostra o login a quem não entrou, mas a página também precisa conferir: nada abaixo pode ser lido sem sessão.
  const member = await getCurrentMember();
  if (!member) return null;

  const [emblem, week, teams, projects, matches] = await Promise.all([
    getGuildEmblem(),
    optional(() => myWeek(member.name)),
    optional(async () => (await listTeams()).teams.filter((t) => vacancies(t) > 0).length),
    optional(async () => (await listProjects()).filter((p) => !p.capture).length),
    optional(async () => {
      const [offers, wants] = await Promise.all([listOffers(), listWants()]);
      return computeMatches(offers, wants, member.id).filter((m) => m.full).length;
    }),
  ]);

  const count = (n: number | null, one: string, many: string) => (n === null ? "" : `${n} ${n === 1 ? one : many}. `);

  const sections: { title: string; hint: string; accent: Accent; items: NavItem[] }[] = [
    {
      title: "Acompanhar",
      hint: "Meta semanal, banco e projetos",
      accent: "teal",
      items: [
        item("/guilda/quadro", "Quadro da guilda", "Pontos da semana, banco do mês e o histórico de cada membro", Trophy),
        item("/guilda/projetos", "Projetos de balls", `${count(projects, "projeto em andamento", "projetos em andamento")}Atualize e acompanhe o que a guilda está farmando`, Target),
        item("/guilda/clones", "Times de clones", `${count(teams, "time com vaga", "times com vaga")}Procure ou entre em um time de 4`, Users),
      ],
    },
    {
      title: "Trocar",
      hint: "Entre os membros da guilda",
      accent: "gold",
      items: [
        item("/guilda/troca/medalhas", "Troca de medalhas", `${count(matches, "troca completa para você", "trocas completas para você")}Marque o que tem e o que quer`, Medal),
        item("/guilda/troca/boosts", "Troca de boosts", "Escolha os tipos e níveis de stone que quer receber do boss", Gem),
        item("/guilda/drops", "Drops do boss", "Cole o log, publique e veja o plano de trocas", Package),
      ],
    },
  ];

  return (
    <div className="space-y-8">
      <PageHeader href="/guilda" title="Guilda" description="Sua semana, as trocas e as missões: tudo o que é só dos membros." />

      {week && <MemberSummary row={week.row} updatedAt={week.updatedAt} />}

      {sections.map((section, i) => (
        <section key={section.title} aria-labelledby={`guilda-${i}`}>
          <div className="mb-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h2 id={`guilda-${i}`} className="text-xl font-semibold tracking-tight">
              {section.title}
            </h2>
            <p className="text-sm text-muted">{section.hint}</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
            {section.items.map((it) => (
              <HomeShortcut key={it.href} item={it} accent={section.accent} />
            ))}
          </div>
        </section>
      ))}

      <Link href="/guilda/troca" className="inline-flex min-h-9 items-center gap-2 text-sm font-semibold text-muted hover:text-gold">
        <ArrowLeftRight className="size-4" aria-hidden /> Ver a página de trocas
      </Link>

      {/* O banner que a guilda usa hoje (quem troca é só o admin). */}
      <Link href="/guilda/banner" className="group flex items-center gap-4 rounded-2xl border border-gold/30 bg-gradient-to-r from-raised via-panel to-panel p-4 shadow-card transition-colors hover:border-gold/60 sm:p-5">
        <span className="grid size-16 shrink-0 place-items-center rounded-full border-[3px] border-gold/80 bg-gradient-to-b from-raised to-ink shadow-lg shadow-black/40 sm:size-20">
          {/* eslint-disable-next-line @next/next/no-img-element -- imagem local pequena e fixa */}
          <img src={emblem.src} alt="" width={80} height={80} className={emblem.banner ? "size-[88%] object-contain" : "size-full rounded-full object-cover"} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-xs font-semibold text-gold">{GUILD.name}</span>
          <span className="mt-0.5 block text-lg font-semibold tracking-tight sm:text-xl">{emblem.banner ? `Banner: ${emblem.banner.name}` : "Banner da guilda"}</span>
          <span className="mt-0.5 block text-sm text-muted">{emblem.level !== null ? `Guilda no nível ${emblem.level}. Ver todos os banners` : "Ver os banners da guilda"}</span>
        </span>
        <ArrowRight className="size-5 shrink-0 text-muted transition-transform group-hover:translate-x-1 group-hover:text-gold" aria-hidden />
      </Link>
    </div>
  );
}
