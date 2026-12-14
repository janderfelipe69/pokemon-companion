import type { BankSource } from "./bank";
import { nameKey } from "./names";

/**
 * Dia ("AAAA-MM-DD") em que o nick apareceu pela primeira vez na sequência de presença atual, olhando as exportações da
 * mais antiga para a mais nova. Se saiu e voltou, vale a volta. Devolve `null` se ele não está na última exportação ou
 * se já estava na primeira (aí não dá para saber quando entrou de verdade).
 */
export function joinDateOf(name: string, exportsAsc: readonly BankSource[]): string | null {
  const key = nameKey(name);
  let present = false;
  let start: string | null = null;
  let startIndex = -1;
  exportsAsc.forEach((e, i) => {
    const here = e.members.some((m) => nameKey(m.name) === key);
    if (here && !present) {
      start = e.exportedAt.slice(0, 10);
      startIndex = i;
    }
    if (!here) start = null;
    present = here;
  });
  return present && startIndex > 0 ? start : null;
}
