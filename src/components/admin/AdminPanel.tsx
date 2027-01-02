"use client";

import { useEffect, useState } from "react";
import { BookOpen, Flag, Gem, Layers, Medal, Package, PiggyBank, Sparkles, Users, type LucideIcon } from "lucide-react";
import { DiamondsManager } from "./DiamondsManager";
import { GuildBannerManager } from "./GuildBannerManager";
import { GuildMembersManager } from "./GuildMembersManager";
import { ItemsManager } from "./ItemsManager";
import { MedalsManager } from "./MedalsManager";
import { PokemonManager } from "./PokemonManager";
import { TalentsManager } from "./TalentsManager";
import { TeamPoolManager } from "./TeamPoolManager";
import { TierPricesManager } from "./TierPricesManager";

type SectionKey = "pokemon" | "tiers" | "medalhas" | "itens" | "talentos" | "times" | "membros" | "banner" | "diamantes";

const SECTIONS: { key: SectionKey; label: string; description: string; icon: LucideIcon }[] = [
  { key: "pokemon", label: "Pokémon", description: "Cadastro e catálogo do site", icon: BookOpen },
  { key: "tiers", label: "Tiers e valores", description: "Valor de cada tier", icon: Layers },
  { key: "medalhas", label: "Medalhas", description: "Buffs, debuffs e % de cada uma", icon: Medal },
  { key: "itens", label: "Itens", description: "Imagens e nomes dos itens", icon: Package },
  { key: "talentos", label: "Talentos", description: "Itens que cada talento pede", icon: Sparkles },
  { key: "times", label: "Time barato", description: "Pokémon úteis do Montador de times", icon: PiggyBank },
  { key: "membros", label: "Membros da guilda", description: "Quem escolhe boosts no botão Guilda", icon: Users },
  { key: "banner", label: "Banner da guilda", description: "Qual banner a guilda usa e o nível dela", icon: Flag },
  { key: "diamantes", label: "Diamantes", description: "Compra e venda: gasto, lucro e saldo", icon: Gem },
];

const isSection = (v: string): v is SectionKey => SECTIONS.some((s) => s.key === v);

/**
 * Painel do admin: um atalho por área (como na página inicial) e só a área escolhida aparece.
 * As já abertas continuam montadas, só escondidas, para você não perder o que ainda não salvou ao trocar de aba.
 */
export function AdminPanel() {
  const [active, setActive] = useState<SectionKey>("pokemon");
  // Cada área só é montada (e busca os dados) quando é aberta pela primeira vez; depois continua montada.
  const [visited, setVisited] = useState<ReadonlySet<SectionKey>>(new Set());
  if (!visited.has(active)) setVisited(new Set([...visited, active]));
  // Sobe a cada mudança na aba Itens, para a aba Talentos atualizar a lista de itens sem recarregar a página.
  const [itemsVersion, setItemsVersion] = useState(0);

  // Lembra a aba no endereço (#medalhas), então F5 e links diretos voltam para o mesmo lugar.
  useEffect(() => {
    const fromHash = () => {
      const h = window.location.hash.replace("#", "");
      if (isSection(h)) setActive(h);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, []);

  function choose(key: SectionKey) {
    setActive(key);
    window.history.replaceState(null, "", `#${key}`);
  }

  return (
    <div className="space-y-6">
      <div role="tablist" aria-label="Áreas da administração" className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-3">
        {SECTIONS.map(({ key, label, description, icon: Icon }) => {
          const on = key === active;
          return (
            <button
              key={key}
              type="button"
              role="tab"
              id={`admin-tab-${key}`}
              aria-selected={on}
              aria-controls={`admin-panel-${key}`}
              onClick={() => choose(key)}
              className={`flex items-center gap-2 rounded-xl border p-2.5 text-left sm:gap-3 sm:p-4 transition-colors ${
                on ? "border-gold bg-raised ring-1 ring-gold/50" : "border-line bg-panel hover:border-gold/40 hover:bg-raised"
              }`}
            >
              <span className={`flex size-9 shrink-0 sm:size-11 items-center justify-center rounded-xl ring-1 ${on ? "bg-gold/15 text-gold ring-gold/40" : "bg-gold/10 text-gold/80 ring-gold/20"}`}>
                <Icon className="size-5" aria-hidden />
              </span>
              <span className="min-w-0">
                <span className={`block text-sm font-semibold leading-tight sm:text-base ${on ? "text-gold" : ""}`}>{label}</span>
                <span className="hidden text-sm text-muted sm:block">{description}</span>
              </span>
            </button>
          );
        })}
      </div>

      <div id="admin-panel-tiers" role="tabpanel" aria-labelledby="admin-tab-tiers" hidden={active !== "tiers"}>
        {visited.has("tiers") && <TierPricesManager />}
      </div>
      <div id="admin-panel-medalhas" role="tabpanel" aria-labelledby="admin-tab-medalhas" hidden={active !== "medalhas"}>
        {visited.has("medalhas") && <MedalsManager />}
      </div>
      <div id="admin-panel-itens" role="tabpanel" aria-labelledby="admin-tab-itens" hidden={active !== "itens"}>
        {visited.has("itens") && <ItemsManager onChanged={() => setItemsVersion((v) => v + 1)} />}
      </div>
      <div id="admin-panel-talentos" role="tabpanel" aria-labelledby="admin-tab-talentos" hidden={active !== "talentos"}>
        {visited.has("talentos") && <TalentsManager itemsVersion={itemsVersion} />}
      </div>
      <div id="admin-panel-times" role="tabpanel" aria-labelledby="admin-tab-times" hidden={active !== "times"}>
        {visited.has("times") && <TeamPoolManager />}
      </div>
      <div id="admin-panel-membros" role="tabpanel" aria-labelledby="admin-tab-membros" hidden={active !== "membros"}>
        {visited.has("membros") && <GuildMembersManager />}
      </div>
      <div id="admin-panel-banner" role="tabpanel" aria-labelledby="admin-tab-banner" hidden={active !== "banner"}>
        {visited.has("banner") && <GuildBannerManager />}
      </div>
      <div id="admin-panel-diamantes" role="tabpanel" aria-labelledby="admin-tab-diamantes" hidden={active !== "diamantes"}>
        {visited.has("diamantes") && <DiamondsManager />}
      </div>
      <div id="admin-panel-pokemon" role="tabpanel" aria-labelledby="admin-tab-pokemon" hidden={active !== "pokemon"}>
        {visited.has("pokemon") && <PokemonManager />}
      </div>
    </div>
  );
}
