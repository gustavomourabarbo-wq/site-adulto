"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Crown, LogOut, Menu, Shield, User, X } from "lucide-react";
import { useState } from "react";

interface NavUser {
  id: string;
  displayName: string;
  role: string;
  effectiveTier: string;
}

export function Navbar({ user }: { user: NavUser | null }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#070709]/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6">
        <div className="flex items-center gap-8">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-rose-600 to-purple-700 text-sm font-bold text-white shadow-lg shadow-rose-900/40">
              N
            </span>
            <span className="font-serif text-xl font-semibold tracking-[0.18em] text-white">
              NOIRVÉ
            </span>
          </Link>

          <nav className="hidden items-center gap-6 text-sm text-zinc-300 md:flex">
            <Link href="/" className="transition hover:text-white">
              Início
            </Link>
            <Link href="/catalog" className="transition hover:text-white">
              Catálogo
            </Link>
            <Link href="/#planos" className="transition hover:text-white">
              Planos
            </Link>
            <Link href="/legal/compliance" className="transition hover:text-white">
              18+ &amp; Licenças
            </Link>
          </nav>
        </div>

        <div className="hidden items-center gap-3 md:flex">
          {user ? (
            <>
              {user.role === "ADMIN" && (
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-purple-500/40 bg-purple-950/40 px-3 py-1.5 text-xs font-semibold text-purple-200 transition hover:bg-purple-900/50"
                >
                  <Shield className="h-3.5 w-3.5" />
                  Painel Admin
                </Link>
              )}
              <Link
                href="/account"
                className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3.5 py-1.5 text-sm text-zinc-200 transition hover:bg-white/10"
              >
                {user.effectiveTier !== "FREE" ? (
                  <Crown className="h-4 w-4 text-rose-400" />
                ) : (
                  <User className="h-4 w-4 text-zinc-400" />
                )}
                <span>{user.displayName}</span>
                <span className="rounded bg-rose-600/20 px-1.5 py-0.5 text-[10px] font-semibold text-rose-300">
                  {user.effectiveTier}
                </span>
              </Link>
              <button
                onClick={handleLogout}
                className="cursor-pointer rounded-lg p-2 text-zinc-400 transition hover:bg-white/5 hover:text-white"
                title="Sair"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-lg px-4 py-2 text-sm font-medium text-zinc-300 transition hover:text-white"
              >
                Entrar
              </Link>
              <Link
                href="/register"
                className="rounded-lg bg-gradient-to-r from-rose-600 to-purple-700 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-rose-950/50 transition hover:brightness-110"
              >
                Criar Conta
              </Link>
            </>
          )}
        </div>

        <button
          onClick={() => setOpen(!open)}
          className="cursor-pointer rounded-lg p-2 text-zinc-300 md:hidden"
          aria-label="Abrir menu"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-white/10 bg-[#0b0b10] px-4 py-4 md:hidden">
          <div className="flex flex-col gap-3 text-sm text-zinc-300">
            <Link href="/" onClick={() => setOpen(false)}>
              Início
            </Link>
            <Link href="/catalog" onClick={() => setOpen(false)}>
              Catálogo
            </Link>
            <Link href="/#planos" onClick={() => setOpen(false)}>
              Planos
            </Link>
            {user ? (
              <>
                <Link href="/account" onClick={() => setOpen(false)}>
                  Minha Conta ({user.effectiveTier})
                </Link>
                {user.role === "ADMIN" && (
                  <Link href="/admin" onClick={() => setOpen(false)} className="text-purple-300">
                    Painel Admin
                  </Link>
                )}
                <button onClick={handleLogout} className="text-left text-rose-400">
                  Sair
                </button>
              </>
            ) : (
              <div className="flex gap-2 pt-2">
                <Link
                  href="/login"
                  onClick={() => setOpen(false)}
                  className="flex-1 rounded-lg border border-white/15 py-2 text-center"
                >
                  Entrar
                </Link>
                <Link
                  href="/register"
                  onClick={() => setOpen(false)}
                  className="flex-1 rounded-lg bg-rose-600 py-2 text-center font-semibold text-white"
                >
                  Criar Conta
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
