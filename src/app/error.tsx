"use client";

import { TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";

/** Se uma página falhar, mostra o aviso no visual do site, com o botão para tentar de novo. */
export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div role="alert">
      <EmptyState
        icon={TriangleAlert}
        title="Não foi possível abrir esta página"
        description="Tente de novo. Se continuar, recarregue o site em alguns instantes."
        action={
          <Button variant="primary" onClick={reset}>
            Tentar de novo
          </Button>
        }
      />
    </div>
  );
}
