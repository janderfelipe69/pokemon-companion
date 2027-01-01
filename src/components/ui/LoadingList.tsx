import { Skeleton } from "./Skeleton";

/** Esqueleto de lista enquanto os dados chegam. */
export function LoadingList({ label = "Carregando...", items = 4 }: { label?: string; items?: number }) {
  return (
    <div role="status" aria-live="polite" className="space-y-3">
      <p className="text-sm text-muted">{label}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {Array.from({ length: items }, (_, i) => (
          <Skeleton key={i} className="h-36" />
        ))}
      </div>
    </div>
  );
}
