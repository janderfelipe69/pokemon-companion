/** Guia de Pokelogs para ATK 5 — autor: Hegress (Sun / Arkham). */
export type TierKey = "1k" | "1.5k" | "3k" | "4k";

export type GuideEntry = {
  id: string;
  name: string;
  tier: TierKey;
  shard?: boolean;
  instance?: boolean;
  shiny?: boolean;
  time?: string;
  note?: string;
};

export const GUIDE_META = {
  author: "Hegress",
  server: "Sun",
  guild: "Arkham",
  goal: 1600,
  total: 1992,
  pokelogs: 166,
  pointsComplete: 10,
  pointsShiny: 2,
};

export const TIERS: { key: TierKey; label: string; count: number; points: number; tone: string }[] = [
  { key: "1k", label: "1k mobs", count: 11, points: 132, tone: "text-teal" },
  { key: "1.5k", label: "1,5k mobs", count: 61, points: 732, tone: "text-gold" },
  { key: "3k", label: "3k mobs", count: 46, points: 552, tone: "text-sky-300" },
  { key: "4k", label: "4k mobs", count: 50, points: 600, tone: "text-rose-300" },
];

type Raw = [string, string?, string?, string?]; // nome, flags (S=shard I=instância *=shiny), tempo, observação

const t = (tier: TierKey, rows: Raw[]): GuideEntry[] =>
  rows.map(([name, f = "", time, note], i) => ({
    id: `${tier}-${i}`,
    name,
    tier,
    shard: f.includes("S"),
    instance: f.includes("I"),
    shiny: f.includes("*"),
    time,
    note,
  }));

export const ENTRIES: GuideEntry[] = [
  ...t("1k", [
    ["Caterpie + Pineco + Weedle", "S", undefined, "Arcane Shard Pineco · 100 pokes"],
    ["Cleffa + Flabébé + Igglybuff", "S", undefined, "Arcane Shard Flabébé · 94 pokes"],
    ["Oddish", "I*"],
    ["Paras", "", undefined, "Junto com Parasect"],
    ["Pidgey + Spearow", "S", undefined, "Arcane Shard Pidgey · 103 pokes"],
    ["Rattata", "I*"],
  ]),
  ...t("1.5k", [
    ["Abra + Drowzee", "S", undefined, "Arcane Shard Abra"],
    ["Aipom", "S", undefined, "Arcane Shard Persian + Raticate · 77 pokes"],
    ["Bulbasaur + Chikorita + Exeggcute", "S", undefined, "Arcane Shard"],
    ["Chimchar", "", "15-20 min"],
    ["Combee", "", "20 min"],
    ["Clefairy + Jigglypuff", "", "50 min"],
    ["Cubone + Sandshrew + Phanpy", "S", undefined, "Arcane Shard Cubone · 50 pokes"],
    ["Cranidos", "", "15-20 min"],
    ["Diglett", "I"],
    ["Eevee + Meowth + Rattata", "S", undefined, "Arcane Shard Meowth · 77 pokes"],
    ["Floette + Snubbull", "S", undefined, "Arcane Shard Floette"],
    ["Gastly", "S", "30 min", "57 pokes"],
    ["Geodude", "I*"],
    ["Gible", "", "20 min"],
    ["Growlithe + Cyndaquil + Charmander", "S", undefined, "Arcane Shard Cyndaquil · 50 pokes"],
    ["Houndour + Deino", "S", undefined, "Arcane Shard Deino · 90 pokes"],
    ["Krabby"], ["Larvitar"], ["Ledyba"],
    ["Magnemite", "I*"],
    ["Magby"],
    ["Mareep + Pichu", "S", "35-40 min", "51 pokes"],
    ["Natu", "", "15-20 min"],
    ["Ponyta"], ["Rhyhorn"],
    ["Shieldon", "", "20 min"],
    ["Shinx", "", "15-20 min"],
    ["Skiddo", "", "20-25 min"],
    ["Slowpoke"],
    ["Slugma + Quilava"],
    ["Snover", "", "20 min"],
    ["Spinarak", "*", "15 min"],
    ["Starly", "", "20 min"],
    ["Squirtle + Totodile + Marill", "S", "~1h20"],
    ["Swinub + Smoochum", "S", undefined, "Arcane Shard Swinub · 90 pokes"],
    ["Timburr", "", "15 min"],
    ["Togepi", "", undefined, "Junto com Togetic"],
    ["Trubbish", "", "15-20 min"],
    ["Turtwig", "", "15 min"],
    ["Voltorb", "I", "30 min"],
    ["Vulpix"],
    ["Wooper", "", "20-25 min"],
    ["Wurmple", "", "20 min"],
  ]),
  ...t("3k", [
    ["Aron"], ["Bagon", "", "35 min"], ["Baltoy", "", "30 min"], ["Barboach", "", "40 min"],
    ["Beldum", "", "30 min"], ["Cacnea", "", "40 min"], ["Charmeleon"],
    ["Corphish", "", "40-45 min"], ["Croconaw", "", "45-50 min"],
    ["Dratini", "S", undefined, "Arcane Shard · 43 pokes"],
    ["Duskull", "", "30-35 min"], ["Farfetch'd", "I", "30 min"], ["Fearow"],
    ["Gabite", "", "30-35 min"], ["Graveler", "I"], ["Grotle", "", "30 min"],
    ["Gurdurr", "I", "30 min"], ["Kadabra"], ["Lotad", "", "25 min"], ["Luxio"], ["Machoke"],
    ["Meditite", "", "25 min"], ["Monferno", "", "30-35 min"], ["Murkrow"],
    ["Numel", "", "30 min"], ["Parasect", "I"], ["Pidgeotto"],
    ["Pikachu", "I", "35-40 min"], ["Poochyena"],
    ["Quilava", "", undefined, "Junto com Slugma"], ["Ralts"],
    ["Raticate", "S", undefined, "Arcane Shard Persian"],
    ["Shuckle"], ["Shuppet"], ["Slowbro"], ["Snorunt"], ["Spheal"],
    ["Staravia", "I", "30 min"], ["Swablu", "", "30 min"], ["Taillow", "I", "25 min"],
    ["Torchic", "", "25 min"], ["Trapinch", "", "40-45 min"], ["Treecko", "", "30 min"],
    ["Tyrogue", "", "30 min"], ["Whismur", "", "25 min"], ["Yanma", "", "45-50 min"],
  ]),
  ...t("4k", [
    ["Ariados"], ["Carvanha", "", "45 min"], ["Chansey", "", "45-50 min"], ["Clefable"],
    ["Cloyster", "", "45-50 min"], ["Combusken", "", "40 min"], ["Dewgong"],
    ["Dodrio", "I", "40 min"], ["Dragonair", "I"], ["Dugtrio", "I", "40 min"],
    ["Electrode", "I"], ["Espeon"], ["Golduck"], ["Grovyle", "", "35 min"], ["Gulpin"],
    ["Hitmonchan", "I", "40-45 min"], ["Hitmonlee", "I", "40-45 min"], ["Hitmontop", "I", "40-45 min"],
    ["Hypno", "", undefined, "Outland"], ["Kirlia"], ["Lairon"], ["Lombre", "", "40 min"],
    ["Loudred"], ["Makuhita"], ["Marowak", "I", "45-50 min"], ["Marshtomp", "", "45 min"],
    ["Metang", "I"], ["Noctowl", "I"], ["Persian"], ["Politoed", "I"], ["Primeape"],
    ["Pupitar", "I"], ["Quagsire", "", "45-50 min"], ["Riolu"], ["Sandslash", "I", "50 min"],
    ["Sealeo", "", "30-35 min"], ["Shelgon"], ["Sneasel"], ["Starmie", "I"], ["Tangela", "I"],
    ["Togetic", "", undefined, "Junto com Togepi"], ["Umbreon", "I"], ["Venomoth", "I"],
    ["Vibrava"], ["Wailmer"], ["Wigglytuff"],
  ]),
];
