import Link from "next/link";
import { BookOpen, Gem } from "lucide-react";
import { buttonClass } from "@/components/ui/Button";
import { Pokeball } from "@/components/ui/Pokeball";
import { TypeStrip } from "@/components/ui/TypeStrip";
import { GUILD } from "@/config/guild";
import type { GuildEmblem } from "@/lib/guild/guildEmblem";

/** As balls da guilda (ícones em /public/guild/balls), mostradas como enfeite. */
const BALLS = ["premier", "ultra", "moon", "alliance", "yume", "sora", "magu", "fast", "heavy", "net", "dusk", "tale", "tinker", "janguru"];

/** Apresentação da guilda: emblema (ou banner em uso), nome, nível e os dois acessos principais. */
export function HomeHero({ emblem }: { emblem: GuildEmblem }) {
  return (
    <section className="relative overflow-hidden rounded-3xl border border-line bg-gradient-to-br from-raised via-panel to-ink shadow-card">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(42rem_18rem_at_92%_0%,rgba(242,184,75,0.14),transparent),radial-gradient(34rem_16rem_at_10%_110%,rgba(67,208,180,0.09),transparent)]"
      />
      <Pokeball variant="line" className="pb-spin-slow pointer-events-none absolute -right-20 -top-20 size-80 text-gold/[0.06]" />

      <div className="relative flex flex-col items-center gap-6 px-5 py-8 text-center sm:px-8 md:flex-row md:gap-10 md:py-10 md:text-left">
        <div className="relative shrink-0">
          <span aria-hidden className="absolute inset-2 rounded-full bg-gold/30 blur-2xl" />
          <div className="relative grid size-32 place-items-center rounded-full border border-gold/30 p-2 sm:size-40">
            <div className="grid size-full place-items-center overflow-hidden rounded-full border-[3px] border-gold/80 bg-gradient-to-b from-raised to-ink shadow-xl shadow-black/40">
              {/* eslint-disable-next-line @next/next/no-img-element -- imagem local pequena e fixa */}
              <img
                src={emblem.src}
                alt={emblem.banner ? `Banner da guilda: ${emblem.banner.name}` : `Emblema da guilda ${GUILD.name}`}
                width={144}
                height={144}
                className={emblem.banner ? "size-[86%] object-contain" : "size-full object-cover"}
              />
            </div>
          </div>
          {emblem.level !== null && (
            <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-gold px-3 py-0.5 text-xs font-bold text-ink">Nível {emblem.level}</span>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <h1 className="bg-gradient-to-r from-gold to-amber-100 bg-clip-text text-4xl font-bold leading-tight tracking-tight text-transparent sm:text-5xl">{GUILD.name}</h1>
          <p className="mt-1 text-sm font-semibold text-fg">
            Pokémon Companion
            {emblem.banner && <span className="font-normal text-muted">, com o banner {emblem.banner.name}</span>}
          </p>
          <p className="mx-auto mt-3 max-w-xl text-muted md:mx-0">O painel da guilda para consultar dados do jogo, planejar caçadas e acompanhar o que é dos membros.</p>
          <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-center md:justify-start">
            <Link href="/pokedex" className={buttonClass("primary", "lg")}>
              <BookOpen className="size-5" aria-hidden /> Abrir a Pokédex
            </Link>
            <Link href="/guilda" className={buttonClass("secondary", "lg")}>
              <Gem className="size-5" aria-hidden /> Área da guilda
            </Link>
          </div>
        </div>
      </div>

      <ul aria-hidden className="relative grid grid-cols-7 place-items-center gap-2 border-t border-line/70 bg-ink/40 px-4 py-3 sm:flex sm:flex-wrap sm:justify-center md:justify-between">
        {BALLS.map((ball) => (
          <li key={ball} className="pb-wiggle origin-center">
            {/* eslint-disable-next-line @next/next/no-img-element -- ícone local pequeno e fixo */}
            <img src={`/guild/balls/${ball}.png`} alt="" width={32} height={32} loading="lazy" className="size-7 rounded-full ring-1 ring-white/10 sm:size-8" />
          </li>
        ))}
      </ul>
      <TypeStrip className="h-1" />
    </section>
  );
}
