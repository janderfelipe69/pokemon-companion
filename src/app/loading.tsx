import { Pokeball } from "@/components/ui/Pokeball";
import { Skeleton } from "@/components/ui/Skeleton";

/** Aparece enquanto uma página carrega: o esqueleto da página, para o conteúdo não "pular". */
export default function Loading() {
  return (
    <div role="status" aria-live="polite" className="space-y-6">
      <div className="flex items-center gap-3 text-muted">
        <Pokeball className="pb-spin size-8" />
        <span className="text-sm font-medium">Carregando...</span>
      </div>
      <Skeleton className="h-10 w-2/3 max-w-sm" />
      <Skeleton className="h-28" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-32" />
        ))}
      </div>
    </div>
  );
}
