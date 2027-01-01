import { RefreshCw } from "lucide-react";
import { Button } from "./Button";

/** "Atualizado às 14:32" + botão para buscar de novo. `stale` avisa quando a última busca falhou. */
export function RefreshStatus({ updatedAt, onRefresh, refreshing = false, stale = false }: { updatedAt: number | null; onRefresh: () => void; refreshing?: boolean; stale?: boolean }) {
  return (
    <div className="flex items-center gap-2 text-xs text-muted">
      {updatedAt !== null && (
        <span className={stale ? "text-gold" : ""}>
          {stale ? "Sem conexão. Dados de " : "Atualizado às "}
          {new Date(updatedAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
        </span>
      )}
      <Button size="sm" onClick={onRefresh} disabled={refreshing} aria-label="Atualizar agora">
        <RefreshCw className={`size-4 ${refreshing ? "motion-safe:animate-spin" : ""}`} aria-hidden /> Atualizar
      </Button>
    </div>
  );
}
