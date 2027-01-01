import { PageHeader } from "@/components/ui/PageHeader";
import { Roulette } from "@/components/roleta/Roulette";
import { toTeamOption } from "@/lib/customTeam";
import { buildPokedexEntries } from "@/lib/pokedex";
import { isMega, megaName } from "@/lib/sealed";
import { getCatalog } from "@/lib/supabase/catalog";

export const metadata = { title: "Roleta de Pokémon | Pokémon Companion" };

/** Atualiza a página a cada 60 s quando os dados vêm do Supabase. */
export const revalidate = 60;

export default async function Page() {
  const { pokemon: catalog } = await getCatalog();
  // O cadastro guarda "Absol" com a variante Mega: o nome mostrado precisa dizer "Mega Absol".
  const pokemon = catalog.map((p) => (isMega(p) ? { ...p, sourceName: megaName(p) } : p));
  // Só Pokémon completos da nossa Pokédex (com tier e imagem), em versão enxuta.
  const options = buildPokedexEntries(pokemon).map(toTeamOption).filter((o) => o.tier && o.image);

  return (
    <>
      <PageHeader href="/roleta" title="Roleta de Pokémon" description="Sem saber qual Pokémon caçar? Coloque na roleta os que você consegue caçar, gire e deixe a sorte decidir. Todos têm a mesma chance." />
      <Roulette options={options} />
    </>
  );
}
