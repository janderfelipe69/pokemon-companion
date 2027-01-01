import { Atk5Guide } from "@/components/atk5/Atk5Guide";
import { Badge } from "@/components/ui/Badge";
import { PageHeader } from "@/components/ui/PageHeader";

export const metadata = { title: "Guia de Pokelogs ATK 5 | Pokémon Companion" };

export default function Atk5Page() {
  return (
    <>
      <PageHeader href="/guia-atk5"
        title="Guia de Pokelogs para ATK 5"
        description="Pokelogs com excelente custo-benefício para chegar aos 1.600 pontos do ATK 5 (10% Attack), usando Arcane Shards e instâncias."
        badge={<Badge tone="teal">por Hegress · Sun · Arkham</Badge>}
      />
      <Atk5Guide />
    </>
  );
}
