"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { recordVisit } from "@/lib/usage";

/** Conta a página aberta (uma vez por troca de endereço). Não desenha nada. */
export function UsageTracker() {
  const pathname = usePathname();
  const last = useRef("");

  useEffect(() => {
    if (last.current === pathname) return;
    last.current = pathname;
    recordVisit(pathname);
  }, [pathname]);

  return null;
}
