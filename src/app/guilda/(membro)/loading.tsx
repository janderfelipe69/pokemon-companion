import { LoadingList } from "@/components/ui/LoadingList";
import { Skeleton } from "@/components/ui/Skeleton";

export default function Loading() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-20" />
      <LoadingList label="Carregando a área da guilda..." items={6} />
    </div>
  );
}
