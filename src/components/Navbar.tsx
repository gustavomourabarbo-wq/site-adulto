"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Crown,
  LogOut,
  Menu,
  Search,
  Shield,
  Upload,
  User as UserIcon,
  X,
  ChevronDown,
} from "lucide-react";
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
  const [searchQuery, setSearchQuery] = useState("");

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/catalog?q=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      router.push("/catalog");
    }
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b border-[#222222] bg-[#0c0c0c] text-white select-none">
      {/* 1. Top Mini Bar */}
      <div className="hidden border-b border-[#1c1c1c] bg-[#080808] px-4 py-1 text-[10px] text-zinc-400 md:block">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <div className="flex items-center gap-4 uppercase tracking-wider">
            <span className="hover:text-zinc-200 cursor-pointer">SPICEVIDS</span>
            <span className="hover:text-zinc-200 cursor-pointer">FANCENTRO</span>
            <span className="hover:text-zinc-200 cursor-pointer">SEXUAL WELLNESS</span>
            <span className="hover:text-zinc-200 cursor-pointer">INSIGHTS</span>
            <span className="hover:text-zinc-200 cursor-pointer">SITES</span>
            <span className="hover:text-zinc-200 cursor-pointer">SHOP</span>
            <Link href="/legal/compliance" className="hover:text-zinc-200">
              TRUST &amp; SAFETY (18+)
            </Link>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-[#ff9000] font-bold">HD 4K VIP</span>
            <span className="text-zinc-500">|</span>
            <span className="cursor-pointer hover:text-white flex items-center gap-1 font-semibold">
              🇧🇷 PT <ChevronDown className="h-3 w-3" />
            </span>
          </div>
        </div>
      </div>

      {/* 2. Main Navigation Bar */}
      <div className="mx-auto flex max-w-7xl items-center justify-between px-3 py-2.5 sm:px-6">
        {/* Left: Mobile Toggle + Logo */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setOpen(!open)}
            className="cursor-pointer rounded p-1.5 text-zinc-300 hover:bg-[#1f1f1f] hover:text-white"
            aria-label="Toggle menu"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>

          <span className="hidden sm:inline-flex items-center gap-1 text-xs text-zinc-400 cursor-pointer hover:text-white">
            ⚧ <ChevronDown className="h-3 w-3" />
          </span>

          {/* Logo Iconic Noirvé (Pornhub style: Black + Orange pill) */}
          <Link href="/" className="flex items-center tracking-tighter">
            <span className="font-black text-2xl tracking-tighter text-white">NOIR</span>
            <span className="ml-1 rounded bg-[#ff9000] px-1.5 py-0.5 font-black text-xl text-black leading-none">
              VÉ
            </span>
          </Link>
        </div>

        {/* Center: Search Bar */}
        <form
          onSubmit={handleSearch}
          className="relative mx-3 flex flex-1 max-w-xl items-center"
        >
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Busca no Noirvé..."
            className="w-full rounded-full border border-[#2a2a2a] bg-[#1a1a1a] py-2 pr-10 pl-4 text-xs text-white placeholder-zinc-500 outline-none transition focus:border-[#ff9000] focus:bg-[#202020]"
          />
          <button
            type="submit"
            className="absolute right-3 cursor-pointer text-zinc-400 hover:text-[#ff9000] transition"
            title="Buscar"
          >
            <Search className="h-4 w-4" />
          </button>
        </form>

        {/* Right: Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Orange Pill Button */}
          <Link
            href="/#planos"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#ff9000] px-3.5 py-1.5 text-xs font-bold text-black shadow-md transition hover:bg-[#ffa31a] active:scale-95 uppercase tracking-wide"
          >
            <Crown className="h-3.5 w-3.5 fill-current" />
            <span className="hidden sm:inline">ASSINAR VIP</span>
            <span className="sm:hidden">VIP</span>
          </Link>

          {/* Upload Button */}
          <Link
            href="/admin"
            className="hidden sm:flex rounded-full bg-[#1c1c1c] p-2 text-zinc-300 hover:bg-[#282828] hover:text-white transition"
            title="Upload / Admin"
          >
            <Upload className="h-4 w-4" />
          </Link>

          {/* User Profile / Login */}
          {user ? (
            <div className="flex items-center gap-2">
              {user.role === "ADMIN" && (
                <Link
                  href="/admin"
                  className="hidden md:inline-flex items-center gap-1 rounded bg-purple-950/70 border border-purple-500/40 px-2 py-1 text-[11px] font-semibold text-purple-200 hover:bg-purple-900"
                >
                  <Shield className="h-3 w-3" />
                  Admin
                </Link>
              )}
              <Link
                href="/account"
                className="flex items-center gap-1.5 rounded-full bg-[#1c1c1c] py-1 px-2.5 text-xs text-zinc-200 hover:bg-[#282828] transition"
              >
                <div className="h-5 w-5 rounded-full bg-[#ff9000] text-black font-bold flex items-center justify-center text-[10px]">
                  {user.displayName.charAt(0).toUpperCase()}
                </div>
                <span className="hidden sm:inline font-medium">{user.displayName}</span>
              </Link>
              <button
                onClick={handleLogout}
                className="cursor-pointer rounded-full p-2 text-zinc-400 hover:bg-[#1c1c1c] hover:text-rose-400 transition"
                title="Sair"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                className="rounded-full border border-white/20 bg-white/5 px-3 py-1 text-xs font-semibold text-zinc-200 hover:bg-white/10 transition"
              >
                Entrar
              </Link>
              <Link
                href="/register"
                className="hidden sm:inline-block rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-zinc-300 hover:text-white transition"
              >
                Criar Conta
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* 3. Sub-Navigation Category Tabs */}
      <div className="hidden border-t border-[#1f1f1f] bg-[#0c0c0c] px-4 md:block">
        <div className="mx-auto flex max-w-7xl items-center gap-6 text-xs font-bold uppercase tracking-wider text-zinc-300">
          <Link
            href="/"
            className="border-b-2 border-[#ff9000] py-2.5 text-white hover:text-white"
          >
            Página Principal
          </Link>
          <Link
            href="/catalog"
            className="border-b-2 border-transparent py-2.5 hover:border-zinc-500 hover:text-white transition"
          >
            Vídeos
          </Link>
          <Link
            href="/catalog"
            className="border-b-2 border-transparent py-2.5 hover:border-zinc-500 hover:text-white transition flex items-center gap-1"
          >
            Categorias <ChevronDown className="h-3 w-3" />
          </Link>
          <Link
            href="/catalog?tier=FREE"
            className="border-b-2 border-transparent py-2.5 hover:border-zinc-500 hover:text-white transition text-emerald-400"
          >
            Grátis (Free)
          </Link>
          <Link
            href="/catalog?tier=PREMIUM"
            className="border-b-2 border-transparent py-2.5 hover:border-zinc-500 hover:text-white transition text-[#ff9000]"
          >
            Lançamentos VIP
          </Link>
          <Link
            href="/catalog?sort=popular"
            className="border-b-2 border-transparent py-2.5 hover:border-zinc-500 hover:text-white transition"
          >
            Mais Populares
          </Link>
          <Link
            href="/#planos"
            className="border-b-2 border-transparent py-2.5 hover:border-zinc-500 hover:text-white transition text-rose-400"
          >
            Planos &amp; Preços
          </Link>
          <Link
            href="/legal/compliance"
            className="border-b-2 border-transparent py-2.5 hover:border-zinc-500 hover:text-white transition text-zinc-400"
          >
            18+ Verificado
          </Link>
        </div>
      </div>

      {/* 4. Mobile Menu Drawer */}
      {open && (
        <div className="border-t border-[#222222] bg-[#111111] px-4 py-4 md:hidden animate-in fade-in duration-150">
          <div className="flex flex-col gap-3 text-xs font-bold uppercase tracking-wider text-zinc-300">
            <Link
              href="/"
              onClick={() => setOpen(false)}
              className="text-[#ff9000] py-1 border-b border-[#222222]"
            >
              Página Principal
            </Link>
            <Link
              href="/catalog"
              onClick={() => setOpen(false)}
              className="py-1 border-b border-[#222222]"
            >
              Catálogo de Vídeos
            </Link>
            <Link
              href="/catalog?tier=FREE"
              onClick={() => setOpen(false)}
              className="py-1 border-b border-[#222222] text-emerald-400"
            >
              Vídeos Grátis
            </Link>
            <Link
              href="/catalog?tier=PREMIUM"
              onClick={() => setOpen(false)}
              className="py-1 border-b border-[#222222] text-[#ff9000]"
            >
              Vídeos Premium &amp; VIP
            </Link>
            <Link
              href="/#planos"
              onClick={() => setOpen(false)}
              className="py-1 border-b border-[#222222] text-rose-400"
            >
              Assinar Plano VIP
            </Link>
            {user ? (
              <>
                <Link
                  href="/account"
                  onClick={() => setOpen(false)}
                  className="py-1 text-zinc-200"
                >
                  Minha Conta ({user.effectiveTier})
                </Link>
                {user.role === "ADMIN" && (
                  <Link
                    href="/admin"
                    onClick={() => setOpen(false)}
                    className="py-1 text-purple-300"
                  >
                    Painel do Administrador
                  </Link>
                )}
                <button
                  onClick={handleLogout}
                  className="text-left py-1 text-rose-400 font-semibold"
                >
                  Sair da Conta
                </button>
              </>
            ) : (
              <div className="flex gap-2 pt-2">
                <Link
                  href="/login"
                  onClick={() => setOpen(false)}
                  className="flex-1 rounded-full border border-white/20 py-2 text-center font-bold text-white"
                >
                  Entrar
                </Link>
                <Link
                  href="/register"
                  onClick={() => setOpen(false)}
                  className="flex-1 rounded-full bg-[#ff9000] py-2 text-center font-bold text-black"
                >
                  Cadastrar
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
