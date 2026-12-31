"use client";

import { useState } from "react";
import { buttonClass } from "@/components/ui/Button";

/** Encerra a sessão de administrador e volta para a tela de login (sem mostrar JSON). */
export function LogoutButton() {
  const [loading, setLoading] = useState(false);

  async function logout() {
    setLoading(true);
    try {
      await fetch("/api/admin/logout", { method: "POST" });
    } finally {
      window.location.href = "/admin";
    }
  }

  return (
    <button
      type="button"
      onClick={logout}
      disabled={loading}
      className={buttonClass("secondary")}
    >
      {loading ? "Saindo…" : "Sair do painel"}
    </button>
  );
}
