"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { X } from "lucide-react";
import { Header } from "./Header";
import { Sidebar } from "./Sidebar";
import { GUILD } from "@/config/guild";
import type { GuildEmblem } from "@/lib/guild/guildEmblem";

export function AppShell({ children, emblem }: { children: ReactNode; emblem: GuildEmblem }) {
  const [open, setOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const drawer = useRef<HTMLDialogElement>(null);
  const close = () => setOpen(false);

  // Itens restritos do menu (ex.: Guilda) só aparecem para quem está logado como admin.
  // Isto é só conveniência visual: a proteção de verdade é feita no servidor, em cada página/rota.
  useEffect(() => {
    let alive = true;
    fetch("/api/admin/session", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { authenticated: false }))
      .then((d) => alive && setIsAdmin(d?.authenticated === true))
      .catch(() => alive && setIsAdmin(false));
    return () => {
      alive = false;
    };
  }, []);

  // Gaveta do celular: <dialog> nativo (Esc fecha e o foco fica preso no menu), com o fundo sem rolagem.
  useEffect(() => {
    const dialog = drawer.current;
    if (!dialog || !open) return;
    dialog.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    // Se a tela virar "de computador" com a gaveta aberta, fecha.
    const desktop = window.matchMedia("(min-width: 64rem)");
    const onChange = () => desktop.matches && setOpen(false);
    desktop.addEventListener("change", onChange);
    return () => {
      desktop.removeEventListener("change", onChange);
      document.body.style.overflow = overflow;
      if (dialog.open) dialog.close();
    };
  }, [open]);

  return (
    <div className="min-h-screen">
      {/* Menu fixo no desktop */}
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-line bg-panel lg:block">
        <Sidebar isAdmin={isAdmin} emblem={emblem} />
      </aside>

      {/* Menu em gaveta no celular */}
      <dialog
        ref={drawer}
        aria-label="Menu"
        onClose={close}
        onClick={(e) => e.target === e.currentTarget && close()}
        className="m-0 h-dvh max-h-none w-72 max-w-[85vw] border-r border-line bg-panel p-0 text-fg shadow-pop backdrop:bg-black/65 lg:hidden"
      >
        {open && (
          <div className="relative h-full">
            <button
              type="button"
              onClick={close}
              aria-label="Fechar menu"
              className="absolute right-2 top-2.5 z-10 flex size-11 items-center justify-center rounded-xl text-muted hover:bg-raised hover:text-fg"
            >
              <X className="size-5" aria-hidden />
            </button>
            <Sidebar onNavigate={close} isAdmin={isAdmin} emblem={emblem} />
          </div>
        )}
      </dialog>

      <div className="lg:pl-64">
        <Header onOpenMenu={() => setOpen(true)} emblem={emblem} />
        <main className="mx-auto w-full max-w-6xl px-4 py-7 sm:px-8 sm:py-10">{children}</main>
        <footer className="mx-auto w-full max-w-6xl border-t border-line/60 px-4 py-6 text-center text-xs text-muted/80 sm:px-8">
          {GUILD.name} · Pokémon Companion
        </footer>
      </div>
    </div>
  );
}
