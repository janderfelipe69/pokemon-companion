"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { fieldClass } from "@/components/ui/field";
import { Notice } from "@/components/ui/Notice";

export function AdminLogin() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });

      const result = await response.json();

      if (!response.ok) {
        setError(result.error ?? "Não foi possível entrar.");
        return;
      }

      window.location.reload();
    } catch {
      setError("Falha de conexão. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-[70vh] items-center justify-center py-12">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md space-y-5 rounded-2xl border border-line bg-panel p-6 shadow-pop sm:p-8"
      >
        <div className="space-y-2">
          <p className="text-sm font-semibold text-gold">
            Pokémon Companion
          </p>
          <h1 className="text-2xl font-bold">Área administrativa</h1>
          <p className="text-sm text-muted">
            Digite sua senha para acessar o painel.
          </p>
        </div>

        <div className="space-y-2">
          <label htmlFor="admin-password" className="text-sm font-medium">
            Senha de administrador
          </label>
          <input
            id="admin-password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
            maxLength={1000}
            className={fieldClass}
            placeholder="Digite sua senha"
          />
        </div>

        {error && (
          <Notice tone="error" role="alert">
            {error}
          </Notice>
        )}

        <Button type="submit" variant="primary" size="lg" className="w-full" disabled={loading || !password}>
          {loading ? "Verificando..." : "Entrar"}
        </Button>
      </form>
    </div>
  );
}
