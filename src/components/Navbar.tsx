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
  Folder,
  Flame,
  Sparkles,
} from "lucide-react";
import { useState, useMemo, useEffect } from "react";

interface NavUser {
  id: string;
  displayName: string;
  role: string;
  effectiveTier: string;
}

interface CategoryNav {
  id: string;
  name: string;
  slug: string;
}

export function Navbar({
  user,
  categories = [],
}: {
  user: NavUser | null;
  categories?: CategoryNav[];
}) {
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [genderOpen, setGenderOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [categorySearch, setCategorySearch] = useState("");
  const [activeCategories, setActiveCategories] = useState<CategoryNav[]>(categories);

  useEffect(() => {
    if (categories && categories.length > 0) {
      setActiveCategories(categories);
    } else {
      fetch("/api/categories")
        .then((res) => res.json())
        .then((data) => {
          if (data?.categories && Array.isArray(data.categories)) {
            setActiveCategories(data.categories);
          }
        })
        .catch(() => {});
    }
  }, [categories]);

  const filteredCategories = useMemo(() => {
    if (!categorySearch.trim()) return activeCategories;
    const term = categorySearch.toLowerCase();
    return activeCategories.filter(
      (c) => c.name.toLowerCase().includes(term) || c.slug.toLowerCase().includes(term)
    );
  }, [activeCategories, categorySearch]);

  const topTags = useMemo(
    () => [
      { name: "Amador", slug: "amateur" },
      { name: "Casais", slug: "couples" },
      { name: "Novinhas", slug: "teen" },
      { name: "Loiras", slug: "blonde" },
      { name: "Morenas", slug: "brunette" },
      { name: "Milf", slug: "milf" },
      { name: "Anal", slug: "anal" },
      { name: "Massagem", slug: "massage" },
      { name: "POV", slug: "pov" },
      { name: "Creampie", slug: "creampie" },
      { name: "Blowjob", slug: "blowjob" },
      { name: "Big Ass", slug: "big-ass" },
    ],
    []
  );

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
    <>
      <header className="sticky top-0 z-50 w-full border-b border-[#222222] bg-[#0c0c0c] text-white select-none">
        {/* 1. Top Mini Bar */}
        <div className="hidden border-b border-[#1c1c1c] bg-[#080808] px-4 py-1 text-[10px] text-zinc-400 md:block">
          <div className="mx-auto flex max-w-7xl items-center justify-between">
            <div className="flex items-center gap-4 uppercase tracking-wider">
              <Link href="/#planos" className="text-[#ff9000] font-bold hover:underline">
                ACERVO 4K SEM ANÚNCIOS
              </Link>
              <Link href="/#planos" className="hover:text-zinc-200">
                PIX INSTANTÂNEO
              </Link>
              <Link href="/#planos" className="hover:text-zinc-200">
                FATURA 100% DISCRETA
              </Link>
              <Link href="/catalog?tier=FREE" className="hover:text-zinc-200">
                PRÉVIAS GRÁTIS
              </Link>
              <Link href="/legal/compliance" className="hover:text-zinc-200">
                SEGURANÇA &amp; CONFORMIDADE (18+)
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
          {/* Left: Menu Toggle + Orientation + Logo */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Hamburger Button: Funciona em Desktop e Mobile */}
            <button
              onClick={() => {
                setSidebarOpen(!sidebarOpen);
                setCategoriesOpen(false);
                setGenderOpen(false);
              }}
              className="cursor-pointer rounded p-1.5 text-zinc-300 hover:bg-[#1f1f1f] hover:text-white transition active:scale-95"
              aria-label="Abrir Menu Lateral"
              title="Menu Principal"
            >
              {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>

            {/* Menu de Orientação / Gênero */}
            <div className="relative">
              <button
                onClick={() => {
                  setGenderOpen(!genderOpen);
                  setCategoriesOpen(false);
                }}
                className="cursor-pointer inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-semibold text-zinc-400 hover:bg-[#1a1a1a] hover:text-white transition"
                title="Orientação"
              >
                <span>⚧</span>
                <ChevronDown className="h-3 w-3" />
              </button>

              {genderOpen && (
                <div className="absolute left-0 top-full mt-2 w-40 rounded-xl border border-[#2b2b2b] bg-[#141414] p-2 shadow-2xl z-50 text-xs">
                  <div className="font-bold text-[10px] text-zinc-400 uppercase px-2 py-1 border-b border-[#222]">
                    Orientação
                  </div>
                  <Link
                    href="/catalog"
                    onClick={() => setGenderOpen(false)}
                    className="block rounded-lg px-2 py-1.5 text-zinc-200 hover:bg-[#ff9000] hover:text-black font-semibold transition"
                  >
                    Heterossexual
                  </Link>
                  <Link
                    href="/catalog?q=gay"
                    onClick={() => setGenderOpen(false)}
                    className="block rounded-lg px-2 py-1.5 text-zinc-200 hover:bg-[#ff9000] hover:text-black font-semibold transition"
                  >
                    Gay
                  </Link>
                  <Link
                    href="/catalog?q=trans"
                    onClick={() => setGenderOpen(false)}
                    className="block rounded-lg px-2 py-1.5 text-zinc-200 hover:bg-[#ff9000] hover:text-black font-semibold transition"
                  >
                    Transgênero
                  </Link>
                  <Link
                    href="/catalog?q=lesbian"
                    onClick={() => setGenderOpen(false)}
                    className="block rounded-lg px-2 py-1.5 text-zinc-200 hover:bg-[#ff9000] hover:text-black font-semibold transition"
                  >
                    Lésbica
                  </Link>
                </div>
              )}
            </div>

            {/* Logo Noirvé Oficial (estilo Pornhub: NOIR branco + VÉ em badge laranja) */}
            <Link href="/" className="flex items-center tracking-tighter">
              <span className="font-black text-xl sm:text-2xl tracking-tighter text-white">NOIR</span>
              <span className="ml-1 rounded bg-[#ff9000] px-1.5 py-0.5 font-black text-lg sm:text-xl text-black leading-none">
                VÉ
              </span>
            </Link>
          </div>

          {/* Center: Search Bar (Desktop) */}
          <form
            onSubmit={handleSearch}
            className="relative mx-3 hidden md:flex flex-1 max-w-xl items-center"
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
              className="inline-flex items-center gap-1.5 rounded-full bg-[#ff9000] px-3 py-1.5 text-xs font-bold text-black shadow-md transition hover:bg-[#ffa31a] active:scale-95 uppercase tracking-wide"
            >
              <Crown className="h-3.5 w-3.5 fill-current" />
              <span className="hidden sm:inline">ASSINAR VIP</span>
              <span className="sm:hidden text-[11px]">VIP</span>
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
              <div className="flex items-center gap-1.5 sm:gap-2">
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
                  className="flex items-center gap-1.5 rounded-full bg-[#1c1c1c] py-1 px-2 sm:px-2.5 text-xs text-zinc-200 hover:bg-[#282828] transition"
                >
                  <div className="h-5 w-5 rounded-full bg-[#ff9000] text-black font-bold flex items-center justify-center text-[10px]">
                    {user.displayName.charAt(0).toUpperCase()}
                  </div>
                  <span className="hidden sm:inline font-medium">{user.displayName}</span>
                </Link>
                <button
                  onClick={handleLogout}
                  className="cursor-pointer rounded-full p-1.5 sm:p-2 text-zinc-400 hover:bg-[#1c1c1c] hover:text-rose-400 transition"
                  title="Sair"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 sm:gap-2">
                <Link
                  href="/login"
                  className="rounded-full border border-white/20 bg-white/5 px-2.5 sm:px-3 py-1 text-xs font-semibold text-zinc-200 hover:bg-white/10 transition"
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

        {/* 2.1 Mobile Search Bar (Dedicated Full Width Row on Mobile) */}
        <div className="md:hidden px-3 pb-2.5 pt-0.5">
          <form onSubmit={handleSearch} className="relative flex w-full items-center">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar no Noirvé..."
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
        </div>

        {/* 3. Sub-Navigation Tabs (Horizontal Swipe on Mobile with overflow-x-auto) */}
        <div className="relative border-t border-[#1f1f1f] bg-[#0c0c0c] px-3 overflow-x-auto scrollbar-none">
          <div className="mx-auto flex min-w-max items-center gap-4 sm:gap-6 text-xs font-bold uppercase tracking-wider text-zinc-300">
            <Link
              href="/"
              className="border-b-2 border-[#ff9000] py-2 sm:py-2.5 text-white hover:text-white"
            >
              Página Principal
            </Link>
            <Link
              href="/catalog"
              className="border-b-2 border-transparent py-2 sm:py-2.5 hover:border-zinc-500 hover:text-white transition"
            >
              Vídeos
            </Link>

            {/* Botão de Categorias com Dropdown Interativo */}
            <button
              onClick={() => {
                setCategoriesOpen(!categoriesOpen);
                setGenderOpen(false);
              }}
              className={`cursor-pointer border-b-2 py-2 sm:py-2.5 transition flex items-center gap-1 font-bold ${
                categoriesOpen
                  ? "border-[#ff9000] text-[#ff9000]"
                  : "border-transparent text-zinc-300 hover:border-zinc-500 hover:text-white"
              }`}
            >
              <span>Categorias ({activeCategories.length || "266"})</span>
              <ChevronDown
                className={`h-3 w-3 transition-transform ${categoriesOpen ? "rotate-180" : ""}`}
              />
            </button>

            <Link
              href="/catalog?tier=FREE"
              className="border-b-2 border-transparent py-2 sm:py-2.5 hover:border-zinc-500 hover:text-white transition text-emerald-400"
            >
              Grátis (Free)
            </Link>
            <Link
              href="/catalog?tier=PREMIUM"
              className="border-b-2 border-transparent py-2 sm:py-2.5 hover:border-zinc-500 hover:text-white transition text-[#ff9000]"
            >
              Lançamentos VIP
            </Link>
            <Link
              href="/catalog?sort=popular"
              className="border-b-2 border-transparent py-2 sm:py-2.5 hover:border-zinc-500 hover:text-white transition"
            >
              Mais Populares
            </Link>
            <Link
              href="/#planos"
              className="border-b-2 border-transparent py-2 sm:py-2.5 hover:border-zinc-500 hover:text-white transition text-rose-400"
            >
              Planos &amp; Preços
            </Link>
            <Link
              href="/legal/compliance"
              className="border-b-2 border-transparent py-2 sm:py-2.5 hover:border-zinc-500 hover:text-white transition text-zinc-400"
            >
              18+ Verificado
            </Link>
          </div>
        </div>

        {/* Mega-Dropdown de Categorias (posicionado fora do overflow horizontal) */}
        {categoriesOpen && (
          <>
            <div
              onClick={() => setCategoriesOpen(false)}
              className="fixed inset-0 top-[88px] bg-black/75 backdrop-blur-sm z-40 transition-opacity"
            />
            <div className="absolute left-0 right-0 top-full border-b border-[#2b2b2b] bg-[#101014] p-3 sm:p-5 shadow-2xl z-50 animate-in fade-in slide-in-from-top-2 duration-150 max-h-[80vh] overflow-y-auto">
              <div className="mx-auto max-w-7xl">
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4 border-b border-[#222222] pb-3">
                  <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-start">
                    <div className="flex items-center gap-2">
                      <Folder className="h-4 w-4 text-[#ff9000]" />
                      <h3 className="font-sans text-xs sm:text-sm font-black uppercase tracking-wider text-white">
                        Categorias Disponíveis ({filteredCategories.length})
                      </h3>
                    </div>
                    <button
                      onClick={() => setCategoriesOpen(false)}
                      className="sm:hidden cursor-pointer rounded border border-[#333] p-1 text-zinc-400 hover:bg-[#222] hover:text-white"
                      title="Fechar"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="flex items-center gap-2 w-full sm:w-80">
                    <div className="relative flex-1">
                      <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-zinc-400" />
                      <input
                        type="text"
                        placeholder="Filtrar por nome..."
                        value={categorySearch}
                        onChange={(e) => setCategorySearch(e.target.value)}
                        className="w-full rounded-full border border-[#333333] bg-[#1a1a1a] py-1.5 pr-3 pl-8 text-xs text-white placeholder-zinc-500 outline-none focus:border-[#ff9000]"
                      />
                    </div>
                    <button
                      onClick={() => setCategoriesOpen(false)}
                      className="hidden sm:inline-flex cursor-pointer rounded border border-[#333] p-1.5 text-zinc-400 hover:bg-[#222] hover:text-white"
                      title="Fechar"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Categorias Mais Populares no Topo */}
                {!categorySearch && topTags.length > 0 && (
                  <div className="mt-3 pb-3 border-b border-[#1f1f1f]">
                    <div className="flex items-center gap-1.5 mb-2 text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                      <Flame className="h-3.5 w-3.5 text-[#ff9000]" />
                      <span>Mais Populares</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {topTags.map((t) => (
                        <Link
                          key={t.slug}
                          href={`/catalog?category=${t.slug}`}
                          prefetch={false}
                          onClick={() => setCategoriesOpen(false)}
                          className="rounded-md border border-[#ff9000]/40 bg-[#ff9000]/10 px-2.5 py-1 text-[11px] font-bold text-[#ff9000] hover:bg-[#ff9000] hover:text-black transition"
                        >
                          🔥 {t.name}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                {/* Todas as Categorias */}
                <div className="mt-3 max-h-72 overflow-y-auto pr-1 sm:pr-2 custom-scrollbar">
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-1.5 sm:gap-2">
                    {filteredCategories.map((c) => (
                      <Link
                        key={c.id}
                        href={`/catalog?category=${c.slug}`}
                        prefetch={false}
                        onClick={() => setCategoriesOpen(false)}
                        className="truncate rounded-md border border-[#222222] bg-[#181818] px-2.5 py-1.5 sm:px-3 sm:py-2 text-[11px] sm:text-xs font-semibold text-zinc-300 transition hover:border-[#ff9000] hover:bg-[#242424] hover:text-[#ff9000]"
                      >
                        {c.name}
                      </Link>
                    ))}
                  </div>
                </div>

                <div className="mt-3 sm:mt-4 flex flex-col sm:flex-row items-start sm:items-center justify-between border-t border-[#222222] pt-3 text-[10px] sm:text-[11px] text-zinc-400 gap-1.5 sm:gap-0">
                  <span>Clique em qualquer categoria para abrir os vídeos correspondentes.</span>
                  <Link
                    href="/categories"
                    onClick={() => setCategoriesOpen(false)}
                    className="font-bold text-[#ff9000] hover:underline uppercase tracking-wide"
                  >
                    Ver Diretório Completo A-Z (/categories) →
                  </Link>
                </div>
              </div>
            </div>
          </>
        )}
      </header>

      {/* 4. Sidebar Drawer Lateral (Abre ao Clicar no Menu ☰ ao Lado do Logo) */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex">
          {/* Fundo escurecido clicável */}
          <div
            className="fixed inset-0 bg-black/80 backdrop-blur-sm transition-opacity"
            onClick={() => setSidebarOpen(false)}
          />

          {/* Gaveta Lateral */}
          <div className="relative flex w-80 max-w-[85vw] flex-col bg-[#111115] border-r border-[#2a2a2a] p-5 shadow-2xl text-white z-10 animate-in slide-in-from-left duration-200">
            {/* Topo do Sidebar */}
            <div className="flex items-center justify-between border-b border-[#222222] pb-4">
              <Link
                href="/"
                onClick={() => setSidebarOpen(false)}
                className="flex items-center tracking-tight"
              >
                <span className="font-black text-xl tracking-tighter text-white">NOIR</span>
                <span className="ml-1 rounded bg-[#ff9000] px-1.5 py-0.5 font-black text-lg text-black">
                  VÉ
                </span>
              </Link>
              <button
                onClick={() => setSidebarOpen(false)}
                className="cursor-pointer rounded-lg p-1.5 text-zinc-400 hover:bg-[#222] hover:text-white transition"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Conteúdo com Rolagem */}
            <div className="flex-1 overflow-y-auto py-4 space-y-6">
              {/* Navegação Rápida */}
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-zinc-400">
                  Navegação
                </span>
                <div className="mt-2 flex flex-col gap-1 text-xs font-bold uppercase tracking-wide text-zinc-200">
                  <Link
                    href="/"
                    onClick={() => setSidebarOpen(false)}
                    className="rounded-lg px-3 py-2 hover:bg-[#ff9000] hover:text-black transition flex items-center justify-between"
                  >
                    <span>Página Principal</span>
                    <span className="text-[10px] text-zinc-400">Home</span>
                  </Link>
                  <Link
                    href="/catalog"
                    onClick={() => setSidebarOpen(false)}
                    className="rounded-lg px-3 py-2 hover:bg-[#ff9000] hover:text-black transition"
                  >
                    Catálogo Completo
                  </Link>
                  <Link
                    href="/catalog?sort=popular"
                    onClick={() => setSidebarOpen(false)}
                    className="rounded-lg px-3 py-2 text-[#ff9000] hover:bg-[#ff9000] hover:text-black transition flex items-center gap-1.5"
                  >
                    <Flame className="h-3.5 w-3.5" />
                    Mais Populares
                  </Link>
                  <Link
                    href="/catalog?tier=FREE"
                    onClick={() => setSidebarOpen(false)}
                    className="rounded-lg px-3 py-2 text-emerald-400 hover:bg-emerald-500 hover:text-black transition"
                  >
                    Vídeos Grátis
                  </Link>
                  <Link
                    href="/#planos"
                    onClick={() => setSidebarOpen(false)}
                    className="rounded-lg px-3 py-2 text-rose-400 hover:bg-rose-600 hover:text-white transition"
                  >
                    Planos VIP (a partir de R$ 29,90)
                  </Link>
                </div>
              </div>

              {/* Categorias Quentes */}
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-zinc-400">
                  Categorias Mais Procuradas
                </span>
                <div className="mt-2 grid grid-cols-2 gap-1.5 text-xs font-semibold">
                  {topTags.map((t) => (
                    <Link
                      key={t.slug}
                      href={`/catalog?category=${t.slug}`}
                      onClick={() => setSidebarOpen(false)}
                      className="rounded border border-[#242424] bg-[#181818] px-2.5 py-1.5 text-zinc-300 hover:border-[#ff9000] hover:text-[#ff9000] transition truncate"
                    >
                      {t.name}
                    </Link>
                  ))}
                </div>
                <Link
                  href="/catalog"
                  onClick={() => setSidebarOpen(false)}
                  className="mt-2 block text-center text-xs font-bold text-[#ff9000] hover:underline"
                >
                  Ver todas as {categories.length || 266} categorias →
                </Link>
              </div>

              {/* Conta / Sessão */}
              <div className="border-t border-[#222222] pt-4">
                {user ? (
                  <div className="space-y-2">
                    <Link
                      href="/account"
                      onClick={() => setSidebarOpen(false)}
                      className="block rounded-lg bg-[#1c1c1c] p-2.5 text-xs text-zinc-200"
                    >
                      <div className="font-bold text-white">{user.displayName}</div>
                      <div className="text-[10px] text-[#ff9000]">Plano {user.effectiveTier}</div>
                    </Link>
                    {user.role === "ADMIN" && (
                      <Link
                        href="/admin"
                        onClick={() => setSidebarOpen(false)}
                        className="block rounded-lg border border-purple-500/40 bg-purple-950/30 p-2 text-xs font-bold text-purple-200"
                      >
                        Painel do Administrador
                      </Link>
                    )}
                    <button
                      onClick={handleLogout}
                      className="w-full text-left rounded-lg p-2 text-xs font-bold text-rose-400 hover:bg-rose-950/30"
                    >
                      Sair da Conta
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    <Link
                      href="/login"
                      onClick={() => setSidebarOpen(false)}
                      className="rounded-full border border-white/20 py-2 text-center text-xs font-bold text-white hover:bg-white/10"
                    >
                      Entrar
                    </Link>
                    <Link
                      href="/register"
                      onClick={() => setSidebarOpen(false)}
                      className="rounded-full bg-[#ff9000] py-2 text-center text-xs font-bold text-black hover:bg-[#ffa31a]"
                    >
                      Criar Conta Grátis
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
