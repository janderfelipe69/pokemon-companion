/**
 * Contagem de acessos às páginas, guardada SÓ no navegador de quem usa (localStorage).
 * Nada vai para o servidor. Alimenta a seção "Mais usados por você" da página inicial.
 */
import { visibleNav, type NavItem } from "@/config/navigation";

const KEY = "pokemon-companion:acessos";

export type Usage = Record<string, number>;

/** Só entram os itens do menu que aparecem para todos (sem o Início e sem os do admin). */
const trackable = visibleNav.filter((item) => item.href !== "/" && !item.adminOnly);

export function readUsage(): Usage {
  try {
    const data: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? "{}");
    if (!data || typeof data !== "object") return {};
    return Object.fromEntries(Object.entries(data).filter((e): e is [string, number] => typeof e[1] === "number" && e[1] > 0));
  } catch {
    return {}; // armazenamento bloqueado ou conteúdo inválido
  }
}

export function recordVisit(pathname: string): void {
  const item = trackable.find((i) => pathname === i.href || pathname.startsWith(`${i.href}/`));
  if (!item) return;
  try {
    const usage = readUsage();
    usage[item.href] = (usage[item.href] ?? 0) + 1;
    window.localStorage.setItem(KEY, JSON.stringify(usage));
  } catch {
    // sem armazenamento: a seção só continua vazia
  }
}

export function clearUsage(): void {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // nada a limpar
  }
}

export function mostUsed(usage: Usage, limit = 4): { item: NavItem; visits: number }[] {
  return trackable
    .map((item) => ({ item, visits: usage[item.href] ?? 0 }))
    .filter((entry) => entry.visits > 0)
    .sort((a, b) => b.visits - a.visits) // empate: mantém a ordem do menu
    .slice(0, limit);
}
