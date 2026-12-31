/** Bloco cinza no lugar do conteúdo que ainda está carregando. */
export function Skeleton({ className = "" }: { className?: string }) {
  return <div aria-hidden className={`rounded-xl bg-raised motion-safe:animate-pulse ${className}`} />;
}
