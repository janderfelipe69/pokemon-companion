import { BookOpen, ListOrdered, Medal, Sparkles } from "lucide-react";
import { HomeHero } from "@/components/home/HomeHero";
import { HomeShortcut, type Accent } from "@/components/home/HomeShortcut";
import { HomeStats, type HomeStat } from "@/components/home/HomeStats";
import { MostUsed } from "@/components/home/MostUsed";
import { NAV_GROUPS, visibleNav, type NavGroup } from "@/config/navigation";
import { getGuildEmblem } from "@/lib/guild/guildEmblem";
import { buildTaskViews } from "@/lib/linkedTasks";
import { getCatalog } from "@/lib/supabase/catalog";
import { getMedals } from "@/lib/supabase/medals";
import { getTalents } from "@/lib/supabase/talents";

/** O banner e os números vêm do banco: a página se refaz sozinha de tempos em tempos, e na hora quando o admin troca o banner. */
export const revalidate = 300;

/** Cor de destaque de cada seção da página inicial. */
const ACCENT: Record<NavGroup, Accent> = { guilda: "gold", consultar: "teal", ferramentas: "gold" };

export default async function HomePage() {
  const [emblem, { pokemon }, { medals }, talents] = await Promise.all([getGuildEmblem(), getCatalog(), getMedals(), getTalents()]);

  // Só informações públicas do próprio site. O que não puder ser lido fica de fora (nada de número inventado).
  const shiny = pokemon.filter((p) => p.variant === "Shiny").length;
  const talentCount = talents.categories.reduce((sum, c) => sum + c.talents.length, 0);
  const stats: HomeStat[] = [
    { href: "/pokedex", label: "Pokémon", value: pokemon.length, detail: `no catálogo, ${shiny.toLocaleString("pt-BR")} Shiny`, icon: BookOpen, color: "text-teal" },
    { href: "/medalhas", label: "Medalhas", value: medals.length, detail: "com buffs para comparar", icon: Medal, color: "text-gold" },
    ...(talentCount > 0 ? [{ href: "/drops", label: "Talentos", value: talentCount, detail: "com os itens que pedem", icon: Sparkles, color: "text-violet" }] : []),
    { href: "/linked-tasks", label: "Linked Tasks", value: buildTaskViews().length, detail: "tarefas na ordem do jogo", icon: ListOrdered, color: "text-info" },
  ];

  // As seções e os atalhos vêm do menu (config/navigation.ts): o que está em construção (hidden) e o que é só do admin ficam de fora.
  const sections = NAV_GROUPS.map((group) => ({
    ...group,
    accent: ACCENT[group.key],
    items: visibleNav.filter((item) => item.group === group.key && !item.adminOnly),
  })).filter((section) => section.items.length > 0);

  return (
    <div className="space-y-8 sm:space-y-10">
      <HomeHero emblem={emblem} />
      <HomeStats stats={stats} />
      <MostUsed />

      <section aria-labelledby="atalhos" className="space-y-8 border-t border-line pt-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="atalhos" className="text-2xl font-bold tracking-tight">
              Atalhos rápidos
            </h2>
            <p className="mt-1 text-sm text-muted">Todas as funcionalidades, separadas por categoria.</p>
          </div>
          <nav aria-label="Ir para a categoria" className="flex flex-wrap gap-2">
            {sections.map((section) => (
              <a key={section.key} href={`#${section.key}`} className="inline-flex min-h-9 items-center gap-2 rounded-full border border-line bg-panel px-3.5 text-sm font-medium text-muted hover:border-gold/50 hover:text-gold">
                {section.label}
                <span className="rounded-full bg-ink/70 px-1.5 text-xs tabular-nums">{section.items.length}</span>
              </a>
            ))}
          </nav>
        </div>

        {sections.map((section) => (
          <section key={section.key} id={section.key} aria-labelledby={`titulo-${section.key}`} className="scroll-mt-24">
            <div className="mb-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h3 id={`titulo-${section.key}`} className="flex items-center gap-2.5 text-lg font-semibold">
                <span aria-hidden className={`h-5 w-1 rounded-full ${section.accent === "teal" ? "bg-teal" : "bg-gold"}`} />
                {section.label}
              </h3>
              <p className="text-sm text-muted">{section.hint}</p>
            </div>
            <div className={`grid gap-3 sm:grid-cols-2 sm:gap-4 ${section.items.length > 2 ? "lg:grid-cols-3" : ""}`}>
              {section.items.map((item) => (
                <HomeShortcut key={item.href} item={item} accent={section.accent} />
              ))}
            </div>
          </section>
        ))}
      </section>
    </div>
  );
}
