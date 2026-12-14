/** Chave para comparar nicks: sem espaços sobrando e sem diferenciar maiúsculas de minúsculas. */
export const nameKey = (text: string): string => text.normalize("NFC").replace(/\s+/g, " ").trim().toLowerCase();

/** Dias inteiros entre duas datas "AAAA-MM-DD" (b - a). */
export function daysBetween(a: string, b: string): number {
  const toDay = (d: string) => Math.floor(Date.UTC(Number(d.slice(0, 4)), Number(d.slice(5, 7)) - 1, Number(d.slice(8, 10))) / 86_400_000);
  return toDay(b) - toDay(a);
}
