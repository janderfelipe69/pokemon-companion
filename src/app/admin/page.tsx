
import { AdminLogin } from "@/components/admin/AdminLogin";
import { LogoutButton } from "@/components/admin/LogoutButton";
import { AdminPanel } from "@/components/admin/AdminPanel";
import { isAdminAuthenticated } from "@/lib/auth/session";

export const metadata = {
  title: "Administração | Pokémon Companion",
};

export const dynamic = "force-dynamic";

export default async function Page() {
  const authenticated = await isAdminAuthenticated();

  if (!authenticated) {
    return <AdminLogin />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-gradient-to-br from-raised to-panel px-6 py-5 shadow-card">
        <div>
          <p className="text-sm font-semibold text-gold">Pokémon Companion</p>
          <h1 className="mt-1 text-2xl font-bold">Painel administrativo</h1>
          <p className="mt-1 text-sm text-muted">Escolha a área que quer editar.</p>
        </div>
        <LogoutButton />
      </div>

      <AdminPanel />
    </div>
  );
}
